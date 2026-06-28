import asyncio
from datetime import datetime, timezone
from uuid import UUID

import structlog
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph import build_agent_graph
from app.core.config import get_settings
from app.db.session import AsyncSessionLocal
from app.models.agent import AgentRunStatus, TaskStatus
from app.services.agent_service import AgentRunService
from app.services.github_service import GitHubService

logger = structlog.get_logger()
settings = get_settings()

STATUS_MAP = {
    "plan": AgentRunStatus.PLANNING,
    "code": AgentRunStatus.CODING,
    "test": AgentRunStatus.TESTING,
    "create_pr": AgentRunStatus.CREATING_PR,
}


class AgentOrchestrator:
    """Orchestrates the full agent lifecycle: plan → code → test → PR."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.agent_service = AgentRunService(db)
        self.graph = build_agent_graph()

    async def execute(self, run_id: UUID) -> None:
        run = await self.agent_service.get_by_id(run_id)
        if not run:
            raise ValueError(f"Agent run {run_id} not found")

        repo = run.repository
        github = GitHubService()

        try:
            run.started_at = datetime.now(timezone.utc)
            await self.agent_service.update_status(run, AgentRunStatus.PLANNING)
            await self.agent_service.add_event(run, "status", "Agent started")

            repo_info = github.get_repo_info(repo.owner, repo.name)

            initial_state = {
                "messages": [],
                "issue_title": run.github_issue_title,
                "issue_body": run.github_issue_body or "",
                "issue_number": run.github_issue_number,
                "repo_owner": repo.owner,
                "repo_name": repo.name,
                "repo_description": repo_info.get("description"),
                "plan": None,
                "tasks": [],
                "current_task_index": 0,
                "code_changes": [],
                "test_results": None,
                "branch_name": None,
                "pr_title": None,
                "pr_body": None,
                "status": "started",
                "error": None,
                "iteration": 0,
                "llm_model": run.llm_model,
            }

            result = dict(initial_state)
            async for event in self.graph.astream(initial_state):
                for node_name, node_output in event.items():
                    if node_name in STATUS_MAP:
                        await self.agent_service.update_status(run, STATUS_MAP[node_name])
                        await self.agent_service.add_event(
                            run, "status", f"Entering {node_name} phase"
                        )
                    result.update(node_output)

            run.plan = result.get("plan")
            run.branch_name = result.get("branch_name")
            if result.get("tasks"):
                await self.agent_service.add_tasks(run, result["tasks"])
            await self.agent_service.add_event(
                run,
                "plan",
                f"Plan created with {len(result.get('tasks', []))} tasks",
                {"plan": result.get("plan")},
            )

            await self.agent_service.update_status(run, AgentRunStatus.CREATING_PR)
            await self.agent_service.add_event(run, "status", "Pushing changes to GitHub")

            branch_name = result.get("branch_name", f"agent/issue-{run.github_issue_number}")
            base_branch = repo.default_branch

            github.create_branch(repo.owner, repo.name, branch_name, base_branch)

            for change in result.get("code_changes", []):
                github.create_or_update_file(
                    owner=repo.owner,
                    repo=repo.name,
                    path=change["path"],
                    content=change["content"],
                    message=change.get("commit_message", f"Agent: update {change['path']}"),
                    branch=branch_name,
                )

            pr = github.create_pull_request(
                owner=repo.owner,
                repo=repo.name,
                title=result.get("pr_title", f"Fix: {run.github_issue_title}"),
                body=result.get("pr_body", f"Automated fix for issue #{run.github_issue_number}"),
                head=branch_name,
                base=base_branch,
            )

            run.pr_number = pr["number"]
            run.pr_url = pr["url"]
            run.completed_at = datetime.now(timezone.utc)
            await self.agent_service.update_status(run, AgentRunStatus.COMPLETED)
            await self.agent_service.add_event(
                run,
                "pr_created",
                f"Pull request #{pr['number']} created",
                {"pr_url": pr["url"]},
            )

            github.add_issue_comment(
                repo.owner,
                repo.name,
                run.github_issue_number,
                f"🤖 **Gitra AI Agent** has created a pull request: {pr['url']}\n\n"
                f"**Plan summary:** {result.get('plan', {}).get('summary', 'N/A')}\n\n"
                f"**Tasks completed:** {len(result.get('tasks', []))}",
            )

            refreshed = await self.agent_service.get_by_id(run.id)
            if refreshed:
                for task in refreshed.tasks:
                    task.status = TaskStatus.COMPLETED
            await self.db.flush()

            logger.info("agent_run_completed", run_id=str(run_id), pr_url=pr["url"])

        except Exception as e:
            logger.exception("agent_run_failed", run_id=str(run_id))
            run.error_message = str(e)
            run.completed_at = datetime.now(timezone.utc)
            await self.agent_service.update_status(run, AgentRunStatus.FAILED)
            await self.agent_service.add_event(run, "error", str(e))
            raise


async def run_agent_async(run_id: str) -> None:
    """Entry point for Celery worker."""
    async with AsyncSessionLocal() as db:
        orchestrator = AgentOrchestrator(db)
        await orchestrator.execute(UUID(run_id))
        await db.commit()


def run_agent_sync(run_id: str) -> None:
    asyncio.run(run_agent_async(run_id))

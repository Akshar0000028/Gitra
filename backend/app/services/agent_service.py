from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.agent import AgentEvent, AgentRun, AgentRunStatus, AgentTask, Repository


class RepositoryService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_or_create(self, owner: str, name: str, **kwargs) -> Repository:
        full_name = f"{owner}/{name}"
        result = await self.db.execute(
            select(Repository).where(Repository.full_name == full_name)
        )
        repo = result.scalar_one_or_none()
        if repo:
            return repo

        repo = Repository(
            owner=owner,
            name=name,
            full_name=full_name,
            default_branch=kwargs.get("default_branch", "main"),
            description=kwargs.get("description"),
        )
        self.db.add(repo)
        await self.db.flush()
        return repo

    async def list_all(self) -> list[Repository]:
        result = await self.db.execute(select(Repository).order_by(Repository.full_name))
        return list(result.scalars().all())

    async def get_by_id(self, repo_id: UUID) -> Repository | None:
        result = await self.db.execute(select(Repository).where(Repository.id == repo_id))
        return result.scalar_one_or_none()


class AgentRunService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create(
        self,
        repository: Repository,
        issue_number: int,
        issue_title: str,
        issue_body: str | None,
        issue_url: str | None,
        llm_provider: str,
        llm_model: str,
        user_id: UUID | None = None,
    ) -> AgentRun:
        run = AgentRun(
            user_id=user_id,
            repository_id=repository.id,
            github_issue_number=issue_number,
            github_issue_title=issue_title,
            github_issue_body=issue_body,
            github_issue_url=issue_url,
            llm_provider=llm_provider,
            llm_model=llm_model,
            status=AgentRunStatus.PENDING,
        )
        self.db.add(run)
        await self.db.flush()
        return run

    async def get_by_id(self, run_id: UUID) -> AgentRun | None:
        result = await self.db.execute(
            select(AgentRun)
            .where(AgentRun.id == run_id)
            .options(
                selectinload(AgentRun.tasks),
                selectinload(AgentRun.events),
                selectinload(AgentRun.repository),
            )
        )
        return result.scalar_one_or_none()

    async def list_all(self, limit: int = 50, offset: int = 0) -> list[AgentRun]:
        result = await self.db.execute(
            select(AgentRun)
            .order_by(AgentRun.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all())

    async def list_by_user(self, user_id: UUID, limit: int = 50, offset: int = 0) -> list[AgentRun]:
        result = await self.db.execute(
            select(AgentRun)
            .where(AgentRun.user_id == user_id)
            .order_by(AgentRun.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(result.scalars().all())

    async def update_status(self, run: AgentRun, status: AgentRunStatus) -> AgentRun:
        run.status = status
        await self.db.flush()
        return run

    async def add_event(
        self,
        run: AgentRun,
        event_type: str,
        message: str,
        metadata: dict | None = None,
    ) -> AgentEvent:
        event = AgentEvent(
            agent_run_id=run.id,
            event_type=event_type,
            message=message,
            event_metadata=metadata,
        )
        self.db.add(event)
        await self.db.flush()
        return event

    async def add_tasks(self, run: AgentRun, tasks: list[dict]) -> list[AgentTask]:
        created = []
        for i, task in enumerate(tasks):
            agent_task = AgentTask(
                agent_run_id=run.id,
                order=i + 1,
                title=task["title"],
                description=task.get("description"),
                files_affected=task.get("files_affected"),
            )
            self.db.add(agent_task)
            created.append(agent_task)
        await self.db.flush()
        return created

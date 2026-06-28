from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import get_settings
from app.db.session import get_db
from app.llm.factory import list_models, resolve_model
from app.models.agent import AgentRunStatus
from app.models.user import User
from app.schemas.agent import (
    AgentRunCreate,
    AgentRunFromIssueCreate,
    AgentRunResponse,
    AgentRunSummary,
    LLMModelResponse,
)
from app.services.agent_service import AgentRunService, RepositoryService
from app.services.github_service import GitHubService
from app.workers.celery_app import run_agent_task

router = APIRouter(prefix="/agent", tags=["agent"])
settings = get_settings()


@router.get("/models", response_model=list[LLMModelResponse])
async def get_available_models():
    return list_models()


@router.post("/runs", response_model=AgentRunResponse, status_code=status.HTTP_201_CREATED)
async def create_agent_run(
    payload: AgentRunCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    repo_service = RepositoryService(db)
    agent_service = AgentRunService(db)

    repo = await repo_service.get_by_id(payload.repository_id)
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found")

    github = GitHubService()
    issue = github.get_issue(repo.owner, repo.name, payload.github_issue_number)
    model = resolve_model(payload.llm_model)

    run = await agent_service.create(
        repository=repo,
        issue_number=issue.number,
        issue_title=issue.title,
        issue_body=issue.body,
        issue_url=issue.html_url,
        llm_provider="nvidia",
        llm_model=model,
        user_id=current_user.id,
    )

    task = run_agent_task.delay(str(run.id))
    run.celery_task_id = task.id
    await db.flush()

    return await agent_service.get_by_id(run.id)


@router.post("/runs/from-issue", response_model=AgentRunResponse, status_code=status.HTTP_201_CREATED)
async def create_run_from_issue(
    payload: AgentRunFromIssueCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    github = GitHubService()
    repo_info = github.get_repo_info(payload.owner, payload.repo)
    issue = github.get_issue(payload.owner, payload.repo, payload.issue_number)

    repo_service = RepositoryService(db)
    repo = await repo_service.get_or_create(
        owner=payload.owner,
        name=payload.repo,
        default_branch=repo_info["default_branch"],
        description=repo_info.get("description"),
    )

    model = resolve_model(payload.llm_model)
    agent_service = AgentRunService(db)
    run = await agent_service.create(
        repository=repo,
        issue_number=issue.number,
        issue_title=issue.title,
        issue_body=issue.body,
        issue_url=issue.html_url,
        llm_provider="nvidia",
        llm_model=model,
        user_id=current_user.id,
    )

    task = run_agent_task.delay(str(run.id))
    run.celery_task_id = task.id
    await db.flush()

    return await agent_service.get_by_id(run.id)


@router.get("/runs", response_model=list[AgentRunSummary])
async def list_agent_runs(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    agent_service = AgentRunService(db)
    return await agent_service.list_by_user(user_id=current_user.id, limit=limit, offset=offset)


@router.get("/runs/{run_id}", response_model=AgentRunResponse)
async def get_agent_run(
    run_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    agent_service = AgentRunService(db)
    run = await agent_service.get_by_id(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Agent run not found")
    if run.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your run")
    return run


@router.post("/runs/{run_id}/cancel", response_model=AgentRunResponse)
async def cancel_agent_run(
    run_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    agent_service = AgentRunService(db)
    run = await agent_service.get_by_id(run_id)
    if not run:
        raise HTTPException(status_code=404, detail="Agent run not found")
    if run.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not your run")

    if run.status in (AgentRunStatus.COMPLETED, AgentRunStatus.FAILED):
        raise HTTPException(status_code=400, detail="Run already finished")

    if run.celery_task_id:
        from app.workers.celery_app import celery_app

        celery_app.control.revoke(run.celery_task_id, terminate=True)

    await agent_service.update_status(run, AgentRunStatus.CANCELLED)
    await agent_service.add_event(run, "cancelled", "Run cancelled by user")
    return run

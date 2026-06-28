from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.agent import GitHubIssueResponse, RepositoryCreate, RepositoryResponse
from app.services.agent_service import RepositoryService
from app.services.github_service import GitHubService

router = APIRouter(prefix="/repositories", tags=["repositories"])


@router.get("", response_model=list[RepositoryResponse])
async def list_repositories(db: AsyncSession = Depends(get_db)):
    service = RepositoryService(db)
    return await service.list_all()


@router.post("", response_model=RepositoryResponse, status_code=status.HTTP_201_CREATED)
async def register_repository(
    payload: RepositoryCreate,
    db: AsyncSession = Depends(get_db),
):
    github = GitHubService()
    repo_info = github.get_repo_info(payload.owner, payload.name)

    service = RepositoryService(db)
    return await service.get_or_create(
        owner=payload.owner,
        name=payload.name,
        default_branch=repo_info["default_branch"],
        description=repo_info.get("description"),
    )


@router.get("/{repo_id}", response_model=RepositoryResponse)
async def get_repository(repo_id: UUID, db: AsyncSession = Depends(get_db)):
    service = RepositoryService(db)
    repo = await service.get_by_id(repo_id)
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found")
    return repo


@router.get("/github/{owner}/{repo}/issues", response_model=list[GitHubIssueResponse])
async def list_github_issues(owner: str, repo: str, state: str = "open"):
    github = GitHubService()
    issues = github.list_issues(owner, repo, state=state)
    return [
        GitHubIssueResponse(
            number=i.number,
            title=i.title,
            body=i.body,
            state=i.state,
            html_url=i.html_url,
            labels=i.labels,
            assignees=i.assignees,
            created_at=i.created_at,
            updated_at=i.updated_at,
        )
        for i in issues
    ]

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.agent import AgentRunStatus, TaskStatus


class RepositoryCreate(BaseModel):
    owner: str = Field(..., min_length=1, max_length=255)
    name: str = Field(..., min_length=1, max_length=255)


class RepositoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner: str
    name: str
    full_name: str
    default_branch: str
    description: str | None
    created_at: datetime
    updated_at: datetime


class AgentTaskResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order: int
    title: str
    description: str | None
    status: TaskStatus
    files_affected: list[str] | None
    result: str | None
    created_at: datetime
    updated_at: datetime


class AgentEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    event_type: str
    message: str
    metadata: dict | None = Field(None, validation_alias="event_metadata")
    created_at: datetime


class AgentRunCreate(BaseModel):
    repository_id: UUID
    github_issue_number: int = Field(..., ge=1)
    llm_model: str | None = None


class AgentRunFromIssueCreate(BaseModel):
    owner: str = Field(..., min_length=1)
    repo: str = Field(..., min_length=1)
    issue_number: int = Field(..., ge=1)
    llm_model: str | None = None


class LLMModelResponse(BaseModel):
    id: str
    label: str
    description: str
    recommended: bool


class AgentRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID | None = None
    repository_id: UUID
    github_issue_number: int
    github_issue_title: str
    github_issue_body: str | None
    github_issue_url: str | None
    status: AgentRunStatus
    plan: dict | None
    branch_name: str | None
    pr_number: int | None
    pr_url: str | None
    error_message: str | None
    llm_provider: str
    llm_model: str
    total_tokens: int
    started_at: datetime | None
    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime
    tasks: list[AgentTaskResponse] = []
    events: list[AgentEventResponse] = []


class AgentRunSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    repository_id: UUID
    github_issue_number: int
    github_issue_title: str
    status: AgentRunStatus
    pr_url: str | None
    created_at: datetime
    updated_at: datetime


class GitHubIssueResponse(BaseModel):
    number: int
    title: str
    body: str | None
    state: str
    html_url: str
    labels: list[str]
    assignees: list[str]
    created_at: datetime
    updated_at: datetime


class HealthResponse(BaseModel):
    status: str
    version: str
    database: str

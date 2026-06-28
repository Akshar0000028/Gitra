from dataclasses import dataclass
from datetime import datetime

import structlog
from github import Auth, Github, GithubException

from app.core.config import get_settings

logger = structlog.get_logger()
settings = get_settings()


@dataclass
class GitHubIssue:
    number: int
    title: str
    body: str | None
    state: str
    html_url: str
    labels: list[str]
    assignees: list[str]
    created_at: datetime
    updated_at: datetime


class GitHubService:
    def __init__(self, token: str | None = None):
        self.token = token or settings.github_token
        if not self.token:
            raise ValueError("GitHub token is required")
        self.client = Github(auth=Auth.Token(self.token))

    def get_issue(self, owner: str, repo: str, issue_number: int) -> GitHubIssue:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            issue = repository.get_issue(issue_number)
            return GitHubIssue(
                number=issue.number,
                title=issue.title,
                body=issue.body,
                state=issue.state,
                html_url=issue.html_url,
                labels=[label.name for label in issue.labels],
                assignees=[a.login for a in issue.assignees],
                created_at=issue.created_at,
                updated_at=issue.updated_at,
            )
        except GithubException as e:
            logger.error("github_issue_fetch_failed", owner=owner, repo=repo, error=str(e))
            raise

    def list_issues(self, owner: str, repo: str, state: str = "open") -> list[GitHubIssue]:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            issues = repository.get_issues(state=state)
            return [
                GitHubIssue(
                    number=issue.number,
                    title=issue.title,
                    body=issue.body,
                    state=issue.state,
                    html_url=issue.html_url,
                    labels=[label.name for label in issue.labels],
                    assignees=[a.login for a in issue.assignees],
                    created_at=issue.created_at,
                    updated_at=issue.updated_at,
                )
                for issue in issues
                if not issue.pull_request  # exclude PRs
            ]
        except GithubException as e:
            logger.error("github_issues_list_failed", owner=owner, repo=repo, error=str(e))
            raise

    def get_repo_info(self, owner: str, repo: str) -> dict:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            return {
                "owner": owner,
                "name": repo,
                "full_name": repository.full_name,
                "default_branch": repository.default_branch,
                "description": repository.description,
            }
        except GithubException as e:
            logger.error("github_repo_fetch_failed", owner=owner, repo=repo, error=str(e))
            raise

    def create_branch(self, owner: str, repo: str, branch_name: str, base_branch: str) -> None:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            source = repository.get_branch(base_branch)
            repository.create_git_ref(
                ref=f"refs/heads/{branch_name}",
                sha=source.commit.sha,
            )
            logger.info("branch_created", branch=branch_name, base=base_branch)
        except GithubException as e:
            if e.status == 422:
                logger.warning("branch_already_exists", branch=branch_name)
                return
            logger.error("branch_creation_failed", branch=branch_name, error=str(e))
            raise

    def create_or_update_file(
        self,
        owner: str,
        repo: str,
        path: str,
        content: str,
        message: str,
        branch: str,
    ) -> None:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            try:
                existing = repository.get_contents(path, ref=branch)
                repository.update_file(
                    path=path,
                    message=message,
                    content=content,
                    sha=existing.sha,
                    branch=branch,
                )
            except GithubException as e:
                if e.status == 404:
                    repository.create_file(
                        path=path,
                        message=message,
                        content=content,
                        branch=branch,
                    )
                else:
                    raise
            logger.info("file_updated", path=path, branch=branch)
        except GithubException as e:
            logger.error("file_update_failed", path=path, error=str(e))
            raise

    def create_pull_request(
        self,
        owner: str,
        repo: str,
        title: str,
        body: str,
        head: str,
        base: str,
    ) -> dict:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            pr = repository.create_pull(title=title, body=body, head=head, base=base)
            logger.info("pr_created", number=pr.number, url=pr.html_url)
            return {
                "number": pr.number,
                "url": pr.html_url,
                "title": pr.title,
            }
        except GithubException as e:
            logger.error("pr_creation_failed", error=str(e))
            raise

    def add_issue_comment(self, owner: str, repo: str, issue_number: int, body: str) -> None:
        try:
            repository = self.client.get_repo(f"{owner}/{repo}")
            issue = repository.get_issue(issue_number)
            issue.create_comment(body)
        except GithubException as e:
            logger.error("issue_comment_failed", error=str(e))
            raise

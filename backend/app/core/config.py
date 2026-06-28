from functools import lru_cache

from pydantic import Field, PostgresDsn, RedisDsn
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "Gitra AI Software Engineer"
    app_version: str = "1.0.0"
    debug: bool = False
    api_prefix: str = "/api/v1"
    secret_key: str = Field(default="change-me-in-production")

    # Database
    database_url: PostgresDsn = Field(
        default="postgresql+asyncpg://gitra:gitra@localhost:5432/gitra"
    )
    database_echo: bool = False

    # Redis / Celery
    redis_url: RedisDsn = Field(default="redis://localhost:6379/0")
    celery_broker_url: str = Field(default="redis://localhost:6379/0")
    celery_result_backend: str = Field(default="redis://localhost:6379/1")

    # LLM — NVIDIA API Catalog (free tier via NVIDIA_API_KEY)
    nvidia_api_key: str | None = None
    nvidia_model: str = "nvidia/nemotron-3-nano-30b-a3b"
    nvidia_temperature: float = 0.1

    llm_provider: str = "nvidia"

    # GitHub
    github_token: str | None = None
    github_webhook_secret: str | None = None
    default_repo_owner: str | None = None
    default_repo_name: str | None = None

    # Auth / JWT
    jwt_secret: str = Field(default="change-me-in-production")
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60 * 24  # 24 hours

    # Agent
    agent_workspace_dir: str = "/tmp/gitra-workspaces"
    agent_max_iterations: int = 10
    agent_test_timeout_seconds: int = 300

    # CORS
    cors_origins: list[str] = Field(
        default=["http://localhost:5173", "http://localhost:3000"]
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()

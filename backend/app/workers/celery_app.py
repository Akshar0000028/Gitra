from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "gitra",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=3600,
    worker_prefetch_multiplier=1,
)


@celery_app.task(name="gitra.run_agent", bind=True, max_retries=2)
def run_agent_task(self, run_id: str) -> dict:
    from app.agents.orchestrator import run_agent_sync

    try:
        run_agent_sync(run_id)
        return {"status": "completed", "run_id": run_id}
    except Exception as exc:
        raise self.retry(exc=exc, countdown=60)

from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import get_settings
from app.core.database import check_database_health
from app.schemas.health import DatabaseHealth, HealthResponse

router = APIRouter(tags=["Health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Application Health Check",
    description="Returns service status, version, environment, and PostgreSQL connectivity.",
)
def get_health() -> HealthResponse:
    """Return the current health status of the API and its database connection."""
    settings = get_settings()
    db_connected, db_error = check_database_health()

    return HealthResponse(
        status="ok" if db_connected else "degraded",
        service=settings.APP_NAME,
        version=settings.APP_VERSION,
        environment=settings.ENVIRONMENT,
        timestamp=datetime.now(timezone.utc),
        database=DatabaseHealth(
            connected=db_connected,
            detail="Connected" if db_connected else db_error,
        ),
    )

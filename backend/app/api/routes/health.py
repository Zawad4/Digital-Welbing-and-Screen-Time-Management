"""Health-check endpoint for verifying backend and SQLite status."""

from __future__ import annotations

import logging
import sqlite3
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status

from app.config import settings
from app.db.connection import get_db
from app.db.schema import check_database_status
from app.schemas.health import HealthResponse

logger = logging.getLogger(__name__)
router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Backend health check")
def get_health() -> HealthResponse:
    """Return service status and live SQLite connectivity."""
    try:
        with get_db() as conn:
            db_ok, table_count = check_database_status(conn)
    except sqlite3.Error as exc:
        logger.exception("Database health check failed.")
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is unavailable.",
        ) from exc

    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.version,
        database_connected=db_ok,
        table_count=table_count,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )

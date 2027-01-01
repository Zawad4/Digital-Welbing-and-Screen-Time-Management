"""FastAPI application entry point for TRACE."""

from __future__ import annotations

import logging
import secrets
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from app.api.routes import applications, health, settings as settings_route, timeline
from app.config import settings
from app.db.schema import init_database
from app.logging_config import configure_logging
from app.services.windows_tracker import tracker

configure_logging(settings.log_level)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize local SQLite schema and manage the background Windows tracker."""
    logger.info("Starting %s v%s on %s:%d", settings.app_name, settings.version, settings.host, settings.port)
    init_database(settings.db_path)
    tracker.start()
    yield
    tracker.stop()
    logger.info("Shutting down %s", settings.app_name)


app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    docs_url="/api/docs",
    redoc_url=None,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "X-Trace-Token"],
)


@app.middleware("http")
async def verify_local_token(
    request: Request,
    call_next: Callable[[Request], Awaitable[Response]],
) -> Response:
    """Protect non-health API routes with X-Trace-Token when TRACE_API_TOKEN is configured."""
    if (
        settings.api_token
        and request.method != "OPTIONS"
        and request.url.path.startswith("/api/v1/")
        and request.url.path != "/api/v1/health"
    ):
        provided = request.headers.get("X-Trace-Token", "")
        if not secrets.compare_digest(provided, settings.api_token):
            return JSONResponse(status_code=401, content={"detail": "Unauthorized local API request."})
    return await call_next(request)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    """Return a clean JSON error response without leaking internal tracebacks."""
    logger.exception("Unhandled exception: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred."},
    )


app.include_router(health.router, prefix="/api/v1")
app.include_router(applications.router, prefix="/api/v1")
app.include_router(timeline.router, prefix="/api/v1")
app.include_router(settings_route.router, prefix="/api/v1")

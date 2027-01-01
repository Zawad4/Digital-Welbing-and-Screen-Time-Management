"""API routes for local user settings and tracker controls."""

from __future__ import annotations

from fastapi import APIRouter

from app.db.repositories import get_all_settings, set_setting
from app.schemas.activity import SettingsResponse, SettingsUpdateRequest
from app.services.windows_tracker import DEFAULT_IDLE_THRESHOLD_SECONDS, tracker

router = APIRouter(prefix="/settings", tags=["settings"])


def _build_response() -> SettingsResponse:
    stored = get_all_settings()
    enabled_raw = stored.get("tracking_enabled", "true").lower()
    idle_raw = stored.get("idle_threshold_seconds")
    try:
        idle_threshold = max(30, int(idle_raw)) if idle_raw else DEFAULT_IDLE_THRESHOLD_SECONDS
    except ValueError:
        idle_threshold = DEFAULT_IDLE_THRESHOLD_SECONDS

    return SettingsResponse(
        tracking_enabled=enabled_raw != "false",
        idle_threshold_seconds=idle_threshold,
    )


@router.get("", response_model=SettingsResponse, summary="Get local settings")
def read_settings() -> SettingsResponse:
    return _build_response()


@router.put("", response_model=SettingsResponse, summary="Update local settings")
def write_settings(payload: SettingsUpdateRequest) -> SettingsResponse:
    if payload.tracking_enabled is not None:
        set_setting("tracking_enabled", "true" if payload.tracking_enabled else "false")
        tracker.set_enabled(payload.tracking_enabled)

    if payload.idle_threshold_seconds is not None:
        set_setting("idle_threshold_seconds", str(payload.idle_threshold_seconds))

    return _build_response()

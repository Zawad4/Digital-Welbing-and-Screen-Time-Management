"""Pydantic schemas for applications, background apps, window details, timeline, and settings."""

from __future__ import annotations

from pydantic import BaseModel, Field


class ApplicationItem(BaseModel):
    id: int
    name: str
    executable_path: str
    category: str
    is_ignored: bool
    total_duration_seconds: int = 0
    session_count: int = 0
    last_active_at: str | None = None
    is_running_background: bool = False


class WindowDetailItem(BaseModel):
    window_title: str
    total_duration_seconds: int
    session_count: int
    last_seen_at: str | None = None


class ApplicationUpdateRequest(BaseModel):
    category: str | None = Field(default=None, min_length=1, max_length=64)
    is_ignored: bool | None = None


class TimelineEvent(BaseModel):
    event_type: str
    id: int
    label: str
    detail: str | None = None
    category: str
    started_at: str
    ended_at: str | None = None
    duration_seconds: int


class SettingsResponse(BaseModel):
    tracking_enabled: bool
    idle_threshold_seconds: int


class SettingsUpdateRequest(BaseModel):
    tracking_enabled: bool | None = None
    idle_threshold_seconds: int | None = Field(default=None, ge=30, le=3600)

"""API routes for chronological activity and idle timeline."""

from __future__ import annotations

from fastapi import APIRouter, Query

from app.db.repositories import get_timeline_events
from app.schemas.activity import TimelineEvent

router = APIRouter(prefix="/timeline", tags=["timeline"])


@router.get("", response_model=list[TimelineEvent], summary="List recent timeline events")
def get_timeline(limit: int = Query(default=100, ge=1, le=500)) -> list[TimelineEvent]:
    return [TimelineEvent(**row) for row in get_timeline_events(limit=limit)]

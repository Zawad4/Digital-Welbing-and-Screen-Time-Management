"""API routes for tracked Windows applications."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query, status

from app.db.repositories import list_applications, update_application
from app.schemas.activity import ApplicationItem, ApplicationUpdateRequest

router = APIRouter(prefix="/applications", tags=["applications"])


@router.get("", response_model=list[ApplicationItem], summary="List tracked applications")
def get_applications(limit: int = Query(default=100, ge=1, le=500)) -> list[ApplicationItem]:
    rows = list_applications(limit=limit)
    return [
        ApplicationItem(
            id=int(r["id"]),
            name=str(r["name"]),
            executable_path=str(r["executable_path"]),
            category=str(r["category"]),
            is_ignored=bool(r["is_ignored"]),
            total_duration_seconds=int(r["total_duration_seconds"]),
            session_count=int(r["session_count"]),
            last_active_at=r["last_active_at"],
        )
        for r in rows
    ]


@router.patch("/{app_id}", response_model=ApplicationItem, summary="Update application settings")
def patch_application(app_id: int, payload: ApplicationUpdateRequest) -> ApplicationItem:
    updated = update_application(
        app_id=app_id,
        category=payload.category,
        is_ignored=payload.is_ignored,
    )
    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found.",
        )
    return ApplicationItem(
        id=int(updated["id"]),
        name=str(updated["name"]),
        executable_path=str(updated["executable_path"]),
        category=str(updated["category"]),
        is_ignored=bool(updated["is_ignored"]),
    )

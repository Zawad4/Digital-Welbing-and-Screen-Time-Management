"""Pydantic schemas for health check responses."""

from __future__ import annotations

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    """Status returned by GET /api/v1/health."""

    status: str = Field(examples=["ok"])
    service: str = Field(examples=["TRACE Local Backend"])
    version: str = Field(examples=["0.1.0"])
    database_connected: bool
    table_count: int
    timestamp: str

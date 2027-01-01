"""Application configuration for the local TRACE backend."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = BASE_DIR / "data" / "trace.db"


@dataclass(frozen=True)
class Settings:
    """Immutable configuration loaded from environment variables with safe local defaults."""

    app_name: str = "TRACE Local Backend"
    version: str = "0.1.0"
    host: str = os.getenv("TRACE_HOST", "127.0.0.1")
    port: int = int(os.getenv("TRACE_PORT", "8765"))
    db_path: Path = Path(os.getenv("TRACE_DB_PATH", str(DEFAULT_DB_PATH)))
    log_level: str = os.getenv("TRACE_LOG_LEVEL", "INFO")
    api_token: str | None = os.getenv("TRACE_API_TOKEN") or None
    cors_origins: tuple[str, ...] = field(
        default_factory=lambda: (
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:1420",
            "http://127.0.0.1:1420",
            "tauri://localhost",
            "https://tauri.localhost",
        )
    )


settings = Settings()

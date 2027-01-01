"""Initial SQLite schema definition and idempotent initialization."""

from __future__ import annotations

import logging
import sqlite3
from pathlib import Path

from app.db.connection import get_db

logger = logging.getLogger(__name__)

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    executable_path TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL DEFAULT 'uncategorized',
    is_ignored INTEGER NOT NULL DEFAULT 0 CHECK (is_ignored IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS activity_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    window_title TEXT,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS background_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL,
    window_title TEXT,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS websites (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    domain TEXT NOT NULL UNIQUE,
    title TEXT,
    category TEXT NOT NULL DEFAULT 'uncategorized',
    visit_count INTEGER NOT NULL DEFAULT 0 CHECK (visit_count >= 0),
    total_duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (total_duration_seconds >= 0),
    last_visited_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS youtube_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    video_id TEXT NOT NULL,
    title TEXT NOT NULL,
    channel_name TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
    watched_seconds INTEGER NOT NULL DEFAULT 0 CHECK (watched_seconds >= 0),
    watched_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS idle_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at TEXT NOT NULL,
    ended_at TEXT,
    duration_seconds INTEGER NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS user_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

-- Indexes for time-range and lookup queries
CREATE INDEX IF NOT EXISTS idx_activity_sessions_app_id ON activity_sessions(application_id);
CREATE INDEX IF NOT EXISTS idx_activity_sessions_started_at ON activity_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_background_sessions_app_id ON background_sessions(application_id);
CREATE INDEX IF NOT EXISTS idx_background_sessions_started_at ON background_sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_websites_last_visited_at ON websites(last_visited_at);
CREATE INDEX IF NOT EXISTS idx_youtube_history_watched_at ON youtube_history(watched_at);
CREATE INDEX IF NOT EXISTS idx_youtube_history_video_id ON youtube_history(video_id);
CREATE INDEX IF NOT EXISTS idx_idle_sessions_started_at ON idle_sessions(started_at);
"""


def init_database(db_path: Path | None = None) -> None:
    """Create all initial tables and indexes if they do not already exist."""
    with get_db(db_path) as conn:
        conn.executescript(SCHEMA_SQL)
    logger.info("SQLite database initialized successfully.")


def check_database_status(conn: sqlite3.Connection) -> tuple[bool, int]:
    """Return whether SQLite is responsive and the number of user tables present."""
    cursor = conn.execute(
        "SELECT COUNT(*) AS table_count FROM sqlite_master "
        "WHERE type = 'table' AND name NOT LIKE 'sqlite_%';"
    )
    row = cursor.fetchone()
    count = int(row["table_count"]) if row is not None else 0
    return True, count

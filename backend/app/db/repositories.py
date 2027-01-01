"""Database repository helpers separating SQLite queries from API routes."""

from __future__ import annotations

import sqlite3
from datetime import datetime, timezone
from typing import Any

from app.db.connection import get_db


def utc_now_iso() -> str:
    """Return the current UTC timestamp as an ISO-8601 string."""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def upsert_application(
    conn: sqlite3.Connection,
    name: str,
    executable_path: str,
    category: str = "uncategorized",
) -> tuple[int, bool]:
    """Insert or fetch an application and return (application_id, is_ignored)."""
    row = conn.execute(
        "SELECT id, is_ignored FROM applications WHERE executable_path = ?",
        (executable_path,),
    ).fetchone()
    if row is not None:
        return int(row["id"]), bool(row["is_ignored"])

    now = utc_now_iso()
    cursor = conn.execute(
        """
        INSERT INTO applications (name, executable_path, category, is_ignored, created_at, updated_at)
        VALUES (?, ?, ?, 0, ?, ?)
        """,
        (name, executable_path, category, now, now),
    )
    return int(cursor.lastrowid), False


def insert_activity_session(
    conn: sqlite3.Connection,
    application_id: int,
    window_title: str | None,
    started_at: str,
    ended_at: str,
    duration_seconds: int,
) -> int:
    """Record a completed or checkpointed foreground activity session."""
    cursor = conn.execute(
        """
        INSERT INTO activity_sessions (application_id, window_title, started_at, ended_at, duration_seconds)
        VALUES (?, ?, ?, ?, ?)
        """,
        (application_id, window_title, started_at, ended_at, max(0, duration_seconds)),
    )
    return int(cursor.lastrowid)


def insert_background_session(
    conn: sqlite3.Connection,
    application_id: int,
    window_title: str | None,
    started_at: str,
    ended_at: str,
    duration_seconds: int,
) -> int:
    """Record open background duration for a non-foreground desktop application."""
    cursor = conn.execute(
        """
        INSERT INTO background_sessions (application_id, window_title, started_at, ended_at, duration_seconds)
        VALUES (?, ?, ?, ?, ?)
        """,
        (application_id, window_title, started_at, ended_at, max(0, duration_seconds)),
    )
    return int(cursor.lastrowid)


def insert_idle_session(
    conn: sqlite3.Connection,
    started_at: str,
    ended_at: str,
    duration_seconds: int,
) -> int:
    """Record a completed idle session."""
    cursor = conn.execute(
        """
        INSERT INTO idle_sessions (started_at, ended_at, duration_seconds)
        VALUES (?, ?, ?)
        """,
        (started_at, ended_at, max(0, duration_seconds)),
    )
    return int(cursor.lastrowid)


def list_applications(limit: int = 100) -> list[dict[str, Any]]:
    """Return tracked foreground applications with aggregated active duration."""
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT
                a.id,
                a.name,
                a.executable_path,
                a.category,
                a.is_ignored,
                COALESCE(SUM(s.duration_seconds), 0) AS total_duration_seconds,
                COUNT(s.id) AS session_count,
                MAX(s.ended_at) AS last_active_at
            FROM applications a
            LEFT JOIN activity_sessions s ON s.application_id = a.id
            GROUP BY a.id
            ORDER BY total_duration_seconds DESC, a.name ASC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def list_background_applications(limit: int = 100) -> list[dict[str, Any]]:
    """Return applications with recorded background open time."""
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT
                a.id,
                a.name,
                a.executable_path,
                a.category,
                a.is_ignored,
                COALESCE(SUM(b.duration_seconds), 0) AS total_duration_seconds,
                COUNT(b.id) AS session_count,
                MAX(b.ended_at) AS last_active_at
            FROM applications a
            INNER JOIN background_sessions b ON b.application_id = a.id
            GROUP BY a.id
            ORDER BY total_duration_seconds DESC, a.name ASC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_application_window_breakdown(app_id: int, limit: int = 50) -> list[dict[str, Any]]:
    """Return per-window-title usage breakdown showing what was viewed inside an app."""
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT
                COALESCE(NULLIF(TRIM(window_title), ''), '(Untitled Window)') AS window_title,
                COALESCE(SUM(duration_seconds), 0) AS total_duration_seconds,
                COUNT(id) AS session_count,
                MAX(ended_at) AS last_seen_at
            FROM activity_sessions
            WHERE application_id = ?
            GROUP BY COALESCE(NULLIF(TRIM(window_title), ''), '(Untitled Window)')
            ORDER BY total_duration_seconds DESC
            LIMIT ?
            """,
            (app_id, limit),
        ).fetchall()
    return [dict(r) for r in rows]


def update_application(
    app_id: int,
    category: str | None = None,
    is_ignored: bool | None = None,
) -> dict[str, Any] | None:
    """Update mutable metadata for an application."""
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM applications WHERE id = ?", (app_id,)).fetchone()
        if existing is None:
            return None

        new_category = category if category is not None else existing["category"]
        new_ignored = int(is_ignored) if is_ignored is not None else int(existing["is_ignored"])
        conn.execute(
            """
            UPDATE applications
            SET category = ?, is_ignored = ?, updated_at = ?
            WHERE id = ?
            """,
            (new_category, new_ignored, utc_now_iso(), app_id),
        )
        updated = conn.execute("SELECT * FROM applications WHERE id = ?", (app_id,)).fetchone()
    return dict(updated) if updated else None


def get_timeline_events(limit: int = 100) -> list[dict[str, Any]]:
    """Return chronological activity and idle sessions."""
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT
                'activity' AS event_type,
                s.id,
                a.name AS label,
                s.window_title AS detail,
                a.category,
                s.started_at,
                s.ended_at,
                s.duration_seconds
            FROM activity_sessions s
            JOIN applications a ON a.id = s.application_id
            UNION ALL
            SELECT
                'idle' AS event_type,
                i.id,
                'Idle Period' AS label,
                NULL AS detail,
                'idle' AS category,
                i.started_at,
                i.ended_at,
                i.duration_seconds
            FROM idle_sessions i
            ORDER BY started_at DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def get_all_settings() -> dict[str, str]:
    """Return all key/value settings from SQLite."""
    with get_db() as conn:
        rows = conn.execute("SELECT key, value FROM user_settings").fetchall()
    return {str(r["key"]): str(r["value"]) for r in rows}


def set_setting(key: str, value: str) -> None:
    """Upsert a setting value in SQLite."""
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO user_settings (key, value, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
            """,
            (key, value, utc_now_iso()),
        )

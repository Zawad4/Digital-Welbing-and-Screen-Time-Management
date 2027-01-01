"""SQLite connection management for TRACE."""

from __future__ import annotations

import logging
import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path

from app.config import settings

logger = logging.getLogger(__name__)


def _ensure_parent_dir(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)


def create_connection(db_path: Path | None = None) -> sqlite3.Connection:
    """Create a configured SQLite connection with foreign keys and WAL mode enabled."""
    target = db_path or settings.db_path
    _ensure_parent_dir(target)

    conn = sqlite3.connect(str(target), timeout=10.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


@contextmanager
def get_db(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    """Context manager that yields a SQLite connection and handles commit/rollback."""
    conn = create_connection(db_path)
    try:
        yield conn
        conn.commit()
    except sqlite3.Error:
        conn.rollback()
        logger.exception("SQLite transaction failed; rolled back.")
        raise
    finally:
        conn.close()

"""Safe headless launcher for the local TRACE FastAPI backend.

Redirects stdout/stderr to backend/data/backend.log when no console is attached
(e.g. when spawned silently by TRACE.exe with CREATE_NO_WINDOW or pythonw.exe).
"""

from __future__ import annotations

import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(parents=True, exist_ok=True)
LOG_PATH = DATA_DIR / "backend.log"

if sys.stdout is None:
    sys.stdout = open(LOG_PATH, "a", encoding="utf-8", buffering=1)  # noqa: SIM115
if sys.stderr is None:
    sys.stderr = open(LOG_PATH, "a", encoding="utf-8", buffering=1)  # noqa: SIM115

import uvicorn  # noqa: E402

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8765,
        log_level="info",
        access_log=False,
    )

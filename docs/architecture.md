# TRACE Architecture Overview

TRACE uses a strictly local-first, decoupled three-layer architecture:

1. **Desktop UI (`desktop/`)**: React + TypeScript + Vite + Tailwind CSS + Recharts, designed to run inside a Tauri 2 desktop shell.
2. **Local Backend (`backend/`)**: Python + FastAPI + Uvicorn bound exclusively to `127.0.0.1`. Handles API validation, optional local token auth (`X-Trace-Token`), logging, and error handling.
3. **Local Database (`backend/data/trace.db`)**: SQLite with foreign keys enabled (`PRAGMA foreign_keys = ON`) and WAL journaling (`PRAGMA journal_mode = WAL`). Never exposed directly to the frontend.

## Privacy Principles

- Localhost-only networking (`127.0.0.1`)
- Zero cloud services or external telemetry
- Never collects keystrokes, screenshots, passwords, or form contents

# Setup and Run Guide

## Prerequisites

- **Python** 3.12+ (tested with `3.14.5`)
- **Node.js** 18+ and **npm** (tested with `v24.15.0`)
- **Git**
- **WebView2 Runtime** (pre-installed on Windows 11)
- **For Tauri 2 desktop builds:**
  - Microsoft Visual Studio C++ Build Tools (*Desktop development with C++*)
  - Rust toolchain (`winget install --id Rustlang.Rustup -e`)

## Running the Backend (FastAPI + SQLite)

```powershell
cd "d:\Screen Time\backend"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8765 --reload
```

- Health endpoint: `http://127.0.0.1:8765/api/v1/health`
- Interactive API docs: `http://127.0.0.1:8765/api/docs`
- Local SQLite database: `backend/data/trace.db` (auto-created on startup, git-ignored)

Optional environment variables:
- `TRACE_HOST` (default `127.0.0.1`)
- `TRACE_PORT` (default `8765`)
- `TRACE_DB_PATH` (default `backend/data/trace.db`)
- `TRACE_LOG_LEVEL` (default `INFO`)
- `TRACE_API_TOKEN` (optional shared secret for `X-Trace-Token` header on non-health `/api/v1/*` routes)

## Running the Frontend (React + Vite)

```powershell
cd "d:\Screen Time\desktop"
npm install
npm run dev
```

Build check:
```powershell
npm run build
```

## Git & GitHub Workflow

```powershell
git add .
git commit -m "feat: complete milestone 1 foundation"
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin feat/milestone-1-foundation
```

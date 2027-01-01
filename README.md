# TRACE – Personal Digital Activity Intelligence

Local-first Windows desktop application for personal digital activity monitoring and analytics. All data remains on your local machine—no cloud services, external analytics, or paid APIs required.

## Status: Milestone 1 (Foundation)

- ✅ Project structure (`backend/`, `desktop/`, `browser-extension/`, `docs/`)
- ✅ Python FastAPI backend bound to `127.0.0.1:8765`
- ✅ SQLite database initialization (`applications`, `activity_sessions`, `websites`, `youtube_history`, `idle_sessions`, `user_settings`)
- ✅ React + TypeScript + Vite + Tailwind CSS + Recharts dark-themed dashboard
- ✅ Real frontend-to-backend health check integration (`GET /api/v1/health`)
- ⏳ Tauri 2 desktop shell (`desktop/src-tauri/`) — pending **MSVC C++ Build Tools** and **Rust (`cargo` / `rustc`)** installation

## Quick Start

See [docs/setup-and-run.md](docs/setup-and-run.md) for detailed instructions.

### 1. Backend
```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8765 --reload
```

### 2. Frontend
```powershell
cd desktop
npm run dev
```

Open `http://127.0.0.1:5173`.

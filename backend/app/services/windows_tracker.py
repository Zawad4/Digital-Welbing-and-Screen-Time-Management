"""Pure-Python Windows active window, background apps, and idle tracker using Win32 ctypes.

Privacy guarantee:
- Reads only open/active window titles, executable paths, and OS idle duration.
- Never collects keystrokes, screenshots, passwords, or form contents.
"""

from __future__ import annotations

import ctypes
import ctypes.wintypes as wintypes
import logging
import sys
import threading
import time
from dataclasses import dataclass
from pathlib import Path

from app.db.connection import get_db
from app.db.repositories import (
    get_all_settings,
    insert_activity_session,
    insert_background_session,
    insert_idle_session,
    upsert_application,
    utc_now_iso,
)

logger = logging.getLogger(__name__)

POLL_SECONDS = 2.0
CHECKPOINT_SECONDS = 10.0
DEFAULT_IDLE_THRESHOLD_SECONDS = 300
PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
DWMWA_CLOAKED = 14

IGNORED_SYSTEM_EXES = {
    "searchhost.exe",
    "shellhost.exe",
    "shellexperiencehost.exe",
    "startmenuexperiencehost.exe",
    "textinputhost.exe",
    "applicationframehost.exe",
    "systemsettings.exe",
    "lockapp.exe",
    "widgetservice.exe",
    "widgets.exe",
    "progman.exe",
    "trace.exe",
    "trace-desktop.exe",
}


@dataclass(frozen=True)
class WindowSnapshot:
    hwnd: int
    app_name: str
    executable_path: str
    window_title: str


class LASTINPUTINFO(ctypes.Structure):
    _fields_ = [
        ("cbSize", wintypes.UINT),
        ("dwTime", wintypes.DWORD),
    ]


def get_idle_seconds() -> float:
    """Return seconds elapsed since the last keyboard or mouse input on Windows."""
    if sys.platform != "win32":
        return 0.0
    info = LASTINPUTINFO()
    info.cbSize = ctypes.sizeof(LASTINPUTINFO)
    if not ctypes.windll.user32.GetLastInputInfo(ctypes.byref(info)):
        return 0.0
    millis = (ctypes.windll.kernel32.GetTickCount() - info.dwTime) & 0xFFFFFFFF
    return max(0.0, millis / 1000.0)


def _snapshot_from_hwnd(hwnd: int) -> WindowSnapshot | None:
    user32 = ctypes.windll.user32
    kernel32 = ctypes.windll.kernel32

    length = user32.GetWindowTextLengthW(hwnd)
    if length <= 0:
        return None

    title_buf = ctypes.create_unicode_buffer(length + 1)
    user32.GetWindowTextW(hwnd, title_buf, length + 1)
    window_title = title_buf.value.strip()
    if not window_title:
        return None

    pid = wintypes.DWORD()
    user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    if not pid.value:
        return None

    handle = kernel32.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, False, pid.value)
    if not handle:
        return None

    try:
        buf_len = wintypes.DWORD(1024)
        exe_buf = ctypes.create_unicode_buffer(buf_len.value)
        if not kernel32.QueryFullProcessImageNameW(handle, 0, exe_buf, ctypes.byref(buf_len)):
            return None
        exe_path = exe_buf.value
    finally:
        kernel32.CloseHandle(handle)

    if Path(exe_path).name.lower() in IGNORED_SYSTEM_EXES:
        return None

    app_name = Path(exe_path).stem or "Unknown"
    return WindowSnapshot(
        hwnd=int(hwnd),
        app_name=app_name,
        executable_path=exe_path,
        window_title=window_title,
    )


def _is_window_cloaked(hwnd: int) -> bool:
    try:
        cloaked = ctypes.c_int(0)
        hr = ctypes.windll.dwmapi.DwmGetWindowAttribute(
            wintypes.HWND(hwnd),
            DWMWA_CLOAKED,
            ctypes.byref(cloaked),
            ctypes.sizeof(cloaked),
        )
        return hr == 0 and cloaked.value != 0
    except Exception:
        return False


def get_foreground_window() -> WindowSnapshot | None:
    """Return the currently focused Windows application metadata, or None."""
    if sys.platform != "win32":
        return None
    hwnd = ctypes.windll.user32.GetForegroundWindow()
    if not hwnd:
        return None
    return _snapshot_from_hwnd(hwnd)


def get_background_windows(foreground_exe: str) -> dict[str, WindowSnapshot]:
    """Enumerate visible top-level desktop windows running in the background."""
    if sys.platform != "win32":
        return {}

    user32 = ctypes.windll.user32
    found: dict[str, WindowSnapshot] = {}
    fg_lower = foreground_exe.lower()

    WNDENUMPROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def enum_cb(hwnd: int, _lparam: int) -> bool:
        if not user32.IsWindowVisible(hwnd):
            return True
        if _is_window_cloaked(hwnd):
            return True
        snap = _snapshot_from_hwnd(hwnd)
        if snap is None:
            return True
        key = snap.executable_path.lower()
        if key == fg_lower or key in found:
            return True
        found[key] = snap
        return True

    user32.EnumWindows(WNDENUMPROC(enum_cb), 0)
    return found


class ActivityTracker:
    """Background daemon thread persisting active foreground, background, and idle sessions."""

    def __init__(self) -> None:
        self._stop_event = threading.Event()
        self._thread: threading.Thread | None = None
        self._enabled = True
        self._current_app_id: int | None = None
        self._current_app_name: str = ""
        self._current_title: str = ""
        self._current_exe: str = ""
        self._current_started_at: str | None = None
        self._current_started_mono: float = 0.0
        self._is_idle = False
        self._idle_started_at: str | None = None
        self._idle_started_mono: float = 0.0
        self._last_bg_sample_mono: float = time.monotonic()
        self._bg_accum: dict[str, tuple[WindowSnapshot, float]] = {}
        self.running_background_exes: set[str] = set()

    @property
    def is_running(self) -> bool:
        return self._thread is not None and self._thread.is_alive()

    @property
    def is_enabled(self) -> bool:
        return self._enabled

    @property
    def current_app_name(self) -> str | None:
        return self._current_app_name or None

    @property
    def current_window_title(self) -> str | None:
        return self._current_title or None

    def set_enabled(self, enabled: bool) -> None:
        self._enabled = enabled
        if not enabled:
            self._flush_active_session()
            self._flush_background_sessions(force=True)
            self._flush_idle_session()

    def start(self) -> None:
        if sys.platform != "win32":
            logger.warning("Windows tracker disabled: unsupported platform %s", sys.platform)
            return
        if self.is_running:
            return
        self._stop_event.clear()
        self._last_bg_sample_mono = time.monotonic()
        self._thread = threading.Thread(target=self._run_loop, name="trace-tracker", daemon=True)
        self._thread.start()
        logger.info("Windows active + background tracker started.")

    def stop(self) -> None:
        self._stop_event.set()
        if self._thread is not None:
            self._thread.join(timeout=3.0)
        self._flush_active_session()
        self._flush_background_sessions(force=True)
        self._flush_idle_session()
        logger.info("Windows activity tracker stopped.")

    def _get_idle_threshold(self) -> int:
        try:
            stored = get_all_settings().get("idle_threshold_seconds")
            return max(30, int(stored)) if stored else DEFAULT_IDLE_THRESHOLD_SECONDS
        except (ValueError, TypeError):
            return DEFAULT_IDLE_THRESHOLD_SECONDS

    def _flush_active_session(self, keep_current: bool = False) -> None:
        if self._current_app_id is None or self._current_started_at is None:
            return
        now_mono = time.monotonic()
        duration = int(now_mono - self._current_started_mono)
        if duration >= 1:
            try:
                with get_db() as conn:
                    insert_activity_session(
                        conn,
                        application_id=self._current_app_id,
                        window_title=self._current_title or None,
                        started_at=self._current_started_at,
                        ended_at=utc_now_iso(),
                        duration_seconds=duration,
                    )
            except Exception:
                logger.exception("Failed to flush active session.")

        if keep_current:
            self._current_started_at = utc_now_iso()
            self._current_started_mono = now_mono
        else:
            self._current_app_id = None
            self._current_app_name = ""
            self._current_title = ""
            self._current_exe = ""
            self._current_started_at = None

    def _flush_background_sessions(self, force: bool = False) -> None:
        if not self._bg_accum:
            return
        now_iso = utc_now_iso()
        to_remove: list[str] = []
        try:
            with get_db() as conn:
                for key, (snap, elapsed) in self._bg_accum.items():
                    if not force and elapsed < CHECKPOINT_SECONDS:
                        continue
                    secs = int(elapsed)
                    if secs >= 1:
                        app_id, is_ignored = upsert_application(
                            conn,
                            name=snap.app_name,
                            executable_path=snap.executable_path,
                        )
                        if not is_ignored:
                            insert_background_session(
                                conn,
                                application_id=app_id,
                                window_title=snap.window_title or None,
                                started_at=now_iso,
                                ended_at=now_iso,
                                duration_seconds=secs,
                            )
                    to_remove.append(key)
        except Exception:
            logger.exception("Failed to flush background sessions.")
        for key in to_remove:
            self._bg_accum.pop(key, None)

    def _flush_idle_session(self) -> None:
        if not self._is_idle or self._idle_started_at is None:
            return
        duration = int(time.monotonic() - self._idle_started_mono)
        if duration >= 1:
            try:
                with get_db() as conn:
                    insert_idle_session(
                        conn,
                        started_at=self._idle_started_at,
                        ended_at=utc_now_iso(),
                        duration_seconds=duration,
                    )
            except Exception:
                logger.exception("Failed to flush idle session.")
        self._is_idle = False
        self._idle_started_at = None

    def _tick(self) -> None:
        if not self._enabled:
            return

        now_mono = time.monotonic()
        delta = max(0.0, min(now_mono - self._last_bg_sample_mono, 10.0))
        self._last_bg_sample_mono = now_mono

        threshold = self._get_idle_threshold()
        idle_secs = get_idle_seconds()

        if idle_secs >= threshold:
            if not self._is_idle:
                self._flush_active_session()
                self._is_idle = True
                self._idle_started_at = utc_now_iso()
                self._idle_started_mono = now_mono - idle_secs
            self.running_background_exes = set()
            return

        if self._is_idle:
            self._flush_idle_session()

        snapshot = get_foreground_window()
        fg_exe = snapshot.executable_path if snapshot else ""

        # Sample background desktop apps (all visible non-foreground titled windows)
        bg_windows = get_background_windows(fg_exe)
        self.running_background_exes = set(bg_windows.keys())
        for key, snap in bg_windows.items():
            prev_snap, prev_elapsed = self._bg_accum.get(key, (snap, 0.0))
            self._bg_accum[key] = (snap if snap.window_title else prev_snap, prev_elapsed + delta)
        self._flush_background_sessions(force=False)

        if snapshot is None:
            return

        if (
            snapshot.executable_path == self._current_exe
            and snapshot.window_title == self._current_title
        ):
            # Periodic checkpoint so the widget updates live even within the same app
            if now_mono - self._current_started_mono >= CHECKPOINT_SECONDS:
                self._flush_active_session(keep_current=True)
            return

        self._flush_active_session()

        try:
            with get_db() as conn:
                app_id, is_ignored = upsert_application(
                    conn,
                    name=snapshot.app_name,
                    executable_path=snapshot.executable_path,
                )
        except Exception:
            logger.exception("Failed to upsert foreground application.")
            return

        if is_ignored:
            return

        self._current_app_id = app_id
        self._current_app_name = snapshot.app_name
        self._current_exe = snapshot.executable_path
        self._current_title = snapshot.window_title
        self._current_started_at = utc_now_iso()
        self._current_started_mono = now_mono

    def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            try:
                self._tick()
            except Exception:
                logger.exception("Unexpected error in tracker loop.")
            self._stop_event.wait(POLL_SECONDS)


tracker = ActivityTracker()

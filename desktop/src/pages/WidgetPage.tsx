import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Maximize2, PauseCircle } from 'lucide-react';
import { fetchApplications } from '../services/api';
import { isTauri, openDashboardWindow } from '../services/tauriBridge';
import type { ApplicationItem, ConnectionState } from '../types';

interface WidgetPageProps {
  connectionState: ConnectionState;
  onExpand?: () => void;
}

const BAR_COLORS = ['bg-indigo-500', 'bg-cyan-400', 'bg-amber-400', 'bg-emerald-400'];

function formatDurationCompact(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${seconds}s`;
}

export function WidgetPage({ connectionState, onExpand }: WidgetPageProps) {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchApplications(10);
      setApps(data.filter((a) => !a.is_ignored && a.total_duration_seconds > 0));
    } catch {
      // Silently retain previous state when backend is starting up
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('widget-transparent');
    document.body.classList.add('widget-transparent');
    return () => {
      document.documentElement.classList.remove('widget-transparent');
      document.body.classList.remove('widget-transparent');
    };
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 5000);
    return () => window.clearInterval(interval);
  }, [load]);

  const handleExpand = useCallback(() => {
    if (isTauri()) {
      void openDashboardWindow();
    } else if (onExpand) {
      onExpand();
    }
  }, [onExpand]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerDownPos.current) return;
    const dx = Math.abs(e.clientX - pointerDownPos.current.x);
    const dy = Math.abs(e.clientY - pointerDownPos.current.y);
    pointerDownPos.current = null;
    if (dx < 6 && dy < 6) {
      handleExpand();
    }
  };

  const totalSeconds = useMemo(
    () => apps.reduce((sum, app) => sum + app.total_duration_seconds, 0),
    [apps]
  );

  const topApps = useMemo(() => apps.slice(0, 4), [apps]);

  return (
    <div className="flex h-screen w-screen items-stretch justify-stretch bg-transparent select-none overflow-hidden">
      <div
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        title="Click to open TRACE dashboard"
        className="flex h-full w-full cursor-pointer flex-col justify-between rounded-[26px] border border-white/10 bg-[#141418]/95 p-5"
      >
        {/* Top Row: Draggable iOS-style header */}
        <div>
          <div
            data-tauri-drag-region
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            className="flex cursor-move items-center justify-between"
          >
            <div data-tauri-drag-region className="flex items-center gap-2">
              <span
                className={`h-2 w-2 rounded-full ${
                  connectionState === 'connected'
                    ? 'bg-emerald-400'
                    : connectionState === 'checking'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-rose-400'
                }`}
              />
              <span
                data-tauri-drag-region
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400"
              >
                Screen Time
              </span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleExpand();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              title="Expand full dashboard"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Hero Duration */}
          <div className="mt-2.5">
            <p className="text-4xl font-semibold tracking-tight text-white tabular-nums">
              {formatDurationCompact(totalSeconds)}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {connectionState === 'connected'
                ? 'Live · Click to expand'
                : 'Connecting to local backend...'}
            </p>
          </div>

          {/* iOS Segmented Usage Bar */}
          <div className="mt-3.5 flex h-2 w-full overflow-hidden rounded-full bg-white/5">
            {totalSeconds > 0 ? (
              topApps.map((app, index) => {
                const pct = Math.max(2, (app.total_duration_seconds / totalSeconds) * 100);
                return (
                  <div
                    key={app.id}
                    className={`${BAR_COLORS[index % BAR_COLORS.length]} h-full transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                );
              })
            ) : (
              <div className="h-full w-full bg-white/5" />
            )}
          </div>
        </div>

        {/* Top Apps List */}
        <div className="mt-3 space-y-1.5">
          {topApps.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.03] px-3 py-2.5 text-xs text-zinc-500">
              <PauseCircle className="h-4 w-4 shrink-0" />
              <span>No app activity recorded yet.</span>
            </div>
          ) : (
            topApps.map((app, index) => (
              <div
                key={app.id}
                className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      BAR_COLORS[index % BAR_COLORS.length]
                    }`}
                  />
                  <span className="truncate text-xs font-medium text-zinc-100">{app.name}</span>
                </div>
                <span className="ml-2 shrink-0 font-mono text-[11px] text-zinc-400 tabular-nums">
                  {formatDurationCompact(app.total_duration_seconds)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

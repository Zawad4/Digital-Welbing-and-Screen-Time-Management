import { useCallback, useEffect, useMemo, useState } from 'react';
import { Maximize2, PauseCircle } from 'lucide-react';
import { fetchApplications } from '../services/api';
import type { ApplicationItem, ConnectionState } from '../types';

interface WidgetPageProps {
  connectionState: ConnectionState;
  onExpand?: () => void;
}

const BAR_COLORS = ['bg-indigo-500', 'bg-cyan-400', 'bg-amber-400', 'bg-emerald-400'];

function formatDurationCompact(seconds: number): { value: string; unit?: string } {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return { value: `${hrs}h ${mins}m` };
  if (mins > 0) return { value: `${mins}m` };
  return { value: `${seconds}s` };
}

export function WidgetPage({ connectionState, onExpand }: WidgetPageProps) {
  const [apps, setApps] = useState<ApplicationItem[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await fetchApplications(10);
      setApps(data.filter((a) => !a.is_ignored));
    } catch {
      // Silently retain previous state when backend is temporarily unavailable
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

  const totalSeconds = useMemo(
    () => apps.reduce((sum, app) => sum + app.total_duration_seconds, 0),
    [apps]
  );

  const topApps = useMemo(() => apps.slice(0, 4), [apps]);
  const totalLabel = formatDurationCompact(totalSeconds);

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-transparent p-3 select-none">
      <div
        data-tauri-drag-region
        className="w-full max-w-[340px] rounded-[28px] border border-white/10 bg-[#141418]/95 p-5 shadow-2xl backdrop-blur-xl"
      >
        {/* Top Row: iOS-style header */}
        <div
          data-tauri-drag-region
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
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-zinc-400">
              Screen Time
            </span>
          </div>
          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              title="Open full dashboard"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Hero Duration */}
        <div className="mt-3">
          <p className="text-4xl font-semibold tracking-tight text-white tabular-nums">
            {totalLabel.value}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {connectionState === 'connected'
              ? 'Local · Auto-updates every 5s'
              : 'Waiting for local backend'}
          </p>
        </div>

        {/* iOS Segmented Usage Bar */}
        <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-full bg-white/5">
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

        {/* Top Apps List */}
        <div className="mt-5 space-y-2.5">
          {topApps.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.03] px-3.5 py-3 text-xs text-zinc-500">
              <PauseCircle className="h-4 w-4 shrink-0" />
              <span>No app activity recorded yet.</span>
            </div>
          ) : (
            topApps.map((app, index) => {
              const dur = formatDurationCompact(app.total_duration_seconds);
              return (
                <div
                  key={app.id}
                  className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                        BAR_COLORS[index % BAR_COLORS.length]
                      }`}
                    />
                    <span className="truncate text-xs font-medium text-zinc-100">{app.name}</span>
                  </div>
                  <span className="ml-3 shrink-0 font-mono text-xs text-zinc-400 tabular-nums">
                    {dur.value}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

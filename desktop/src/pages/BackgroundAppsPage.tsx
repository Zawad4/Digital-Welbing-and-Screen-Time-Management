import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { fetchBackgroundApplications } from '../services/api';
import type { ApplicationItem } from '../types';

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function BackgroundAppsPage() {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setApps(await fetchBackgroundApplications());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load background apps.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 10000);
    return () => window.clearInterval(interval);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-400">
          Open desktop apps running behind your active window (auto-updates every 10s).
        </p>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-2 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-surface-3"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-1">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border-subtle bg-surface-2/60 text-zinc-400">
            <tr>
              <th className="px-4 py-3 font-medium">Application</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Samples</th>
              <th className="px-4 py-3 font-medium text-right">Background Open Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {loading && apps.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  Loading background applications...
                </td>
              </tr>
            ) : apps.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-zinc-500">
                  No background app time recorded yet. Open two or more apps to track background
                  duration.
                </td>
              </tr>
            ) : (
              apps.map((app) => (
                <tr key={app.id} className="transition hover:bg-surface-2/40">
                  <td className="px-4 py-3">
                    <p className="font-medium text-zinc-100">{app.name}</p>
                    <p className="max-w-md truncate font-mono text-[11px] text-zinc-500">
                      {app.executable_path}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {app.is_running_background ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        Running now
                      </span>
                    ) : (
                      <span className="rounded-full bg-surface-3 px-2 py-0.5 text-[11px] text-zinc-400">
                        Closed
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-300">{app.session_count}</td>
                  <td className="px-4 py-3 text-right font-mono text-zinc-200">
                    {formatDuration(app.total_duration_seconds)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

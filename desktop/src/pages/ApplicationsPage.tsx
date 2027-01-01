import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { fetchApplications, updateApplication } from '../services/api';
import type { ApplicationItem } from '../types';

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function ApplicationsPage() {
  const [apps, setApps] = useState<ApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setApps(await fetchApplications());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleIgnored = async (app: ApplicationItem) => {
    try {
      const updated = await updateApplication(app.id, { is_ignored: !app.is_ignored });
      setApps((prev) =>
        prev.map((item) => (item.id === app.id ? { ...item, is_ignored: updated.is_ignored } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update application.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-400">
          {apps.length} tracked application{apps.length === 1 ? '' : 's'} stored locally in SQLite.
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
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Sessions</th>
              <th className="px-4 py-3 font-medium">Total Time</th>
              <th className="px-4 py-3 font-medium text-right">Tracking</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {loading && apps.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  Loading tracked applications...
                </td>
              </tr>
            ) : apps.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                  No applications recorded yet. Keep the backend running while you use Windows.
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
                    <span className="rounded bg-surface-3 px-2 py-0.5 text-[11px] text-zinc-300">
                      {app.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-zinc-300">{app.session_count}</td>
                  <td className="px-4 py-3 font-mono text-zinc-200">
                    {formatDuration(app.total_duration_seconds)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void toggleIgnored(app)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                        app.is_ignored
                          ? 'border-zinc-700 bg-surface-2 text-zinc-400 hover:text-zinc-200'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                      }`}
                    >
                      {app.is_ignored ? (
                        <>
                          <EyeOff className="h-3 w-3" /> Ignored
                        </>
                      ) : (
                        <>
                          <Eye className="h-3 w-3" /> Active
                        </>
                      )}
                    </button>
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

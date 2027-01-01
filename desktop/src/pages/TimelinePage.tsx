import { useCallback, useEffect, useState } from 'react';
import { Activity, PauseCircle, RefreshCw } from 'lucide-react';
import { fetchTimeline } from '../services/api';
import type { TimelineEvent } from '../types';

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

export function TimelinePage() {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEvents(await fetchTimeline());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load timeline.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-400">
          Recent foreground activity and idle periods (most recent first).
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

      <div className="rounded-xl border border-border-subtle bg-surface-1">
        {loading && events.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-zinc-500">Loading timeline...</p>
        ) : events.length === 0 ? (
          <p className="px-5 py-8 text-center text-xs text-zinc-500">
            No completed sessions yet. Switch between windows while the backend is running.
          </p>
        ) : (
          <div className="divide-y divide-border-subtle">
            {events.map((event) => (
              <div
                key={`${event.event_type}-${event.id}`}
                className="flex items-center justify-between gap-4 px-5 py-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      event.event_type === 'idle'
                        ? 'bg-zinc-800 text-zinc-400'
                        : 'bg-indigo-500/15 text-indigo-400'
                    }`}
                  >
                    {event.event_type === 'idle' ? (
                      <PauseCircle className="h-4 w-4" />
                    ) : (
                      <Activity className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-zinc-100">{event.label}</p>
                    <p className="truncate text-[11px] text-zinc-500">
                      {event.detail || (event.event_type === 'idle' ? 'No user input detected' : '—')}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-xs text-zinc-200">
                    {formatDuration(event.duration_seconds)}
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    {new Date(event.started_at).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

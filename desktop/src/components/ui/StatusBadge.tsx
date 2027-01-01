import { RefreshCw } from 'lucide-react';
import type { ConnectionState } from '../../types';

interface StatusBadgeProps {
  state: ConnectionState;
  onRetry?: () => void;
}

export function StatusBadge({ state, onRetry }: StatusBadgeProps) {
  const styles: Record<ConnectionState, { dot: string; text: string; label: string }> = {
    connected: {
      dot: 'bg-emerald-400',
      text: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
      label: 'Backend Connected',
    },
    disconnected: {
      dot: 'bg-rose-400',
      text: 'text-rose-300 border-rose-500/30 bg-rose-500/10',
      label: 'Backend Disconnected',
    },
    checking: {
      dot: 'bg-amber-400 animate-pulse',
      text: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
      label: 'Checking Backend',
    },
  };

  const current = styles[state];

  return (
    <div className="flex items-center gap-2">
      <div
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${current.text}`}
      >
        <span className={`h-2 w-2 rounded-full ${current.dot}`} />
        {current.label}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          title="Refresh backend connection"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle bg-surface-2 text-zinc-400 transition hover:text-zinc-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

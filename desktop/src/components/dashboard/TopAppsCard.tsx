import type { SampleAppItem } from '../../types';

interface TopAppsCardProps {
  items: SampleAppItem[];
}

export function TopAppsCard({ items }: TopAppsCardProps) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-1 p-5 shadow-sm">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-zinc-100">Top Applications</h3>
        <p className="text-xs text-zinc-500">Most used today (sample data)</p>
      </div>

      <div className="space-y-4">
        {items.map((app) => (
          <div key={app.name} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div>
                <span className="font-medium text-zinc-200">{app.name}</span>
                <span className="ml-2 text-zinc-500">{app.category}</span>
              </div>
              <span className="font-mono text-zinc-300">{app.duration}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3">
              <div
                className="h-full rounded-full bg-indigo-500 transition-all"
                style={{ width: `${app.sharePercent}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

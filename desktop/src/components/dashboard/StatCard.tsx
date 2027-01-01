import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string;
  subtitle: string;
  icon: LucideIcon;
  badge?: string;
}

export function StatCard({ label, value, subtitle, icon: Icon, badge }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border-subtle bg-surface-1 p-5 shadow-sm transition hover:border-zinc-700/80">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
          {label}
        </span>
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-indigo-400">
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight text-zinc-100">{value}</span>
        {badge && (
          <span className="rounded bg-surface-3 px-1.5 py-0.5 text-[10px] font-medium text-zinc-400">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-xs text-zinc-500">{subtitle}</p>
    </div>
  );
}

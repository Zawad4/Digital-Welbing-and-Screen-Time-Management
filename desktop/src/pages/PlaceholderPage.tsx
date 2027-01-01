import type { LucideIcon } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  milestone: string;
}

export function PlaceholderPage({
  title,
  description,
  icon: Icon,
  milestone,
}: PlaceholderPageProps) {
  return (
    <div className="flex min-h-[420px] flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle bg-surface-1/60 p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-surface-2 text-indigo-400">
        <Icon className="h-6 w-6" />
      </div>
      <h2 className="mt-4 text-base font-semibold text-zinc-100">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-zinc-400">{description}</p>
      <span className="mt-4 rounded-full border border-border-subtle bg-surface-2 px-3 py-1 text-xs font-medium text-zinc-300">
        Planned for {milestone}
      </span>
    </div>
  );
}

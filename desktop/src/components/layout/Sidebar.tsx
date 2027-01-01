import {
  Activity,
  AppWindow,
  Clock,
  Globe,
  LayoutDashboard,
  Minimize2,
  Settings,
  Youtube,
} from 'lucide-react';
import type { NavRoute } from '../../types';

interface SidebarProps {
  activeRoute: NavRoute;
  onSelect: (route: NavRoute) => void;
  onOpenWidget: () => void;
}

const NAV_ITEMS: Array<{ id: NavRoute; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: AppWindow },
  { id: 'websites', label: 'Websites', icon: Globe },
  { id: 'youtube', label: 'YouTube', icon: Youtube },
  { id: 'timeline', label: 'Timeline', icon: Clock },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activeRoute, onSelect, onOpenWidget }: SidebarProps) {
  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-border-subtle bg-surface-1">
      <div className="flex h-16 items-center gap-2.5 border-b border-border-subtle px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
          <Activity className="h-4.5 w-4.5" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-wide text-zinc-100">TRACE</p>
          <p className="text-[10px] uppercase tracking-widest text-zinc-500">Local Intelligence</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeRoute === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-500/15 text-indigo-300'
                  : 'text-zinc-400 hover:bg-surface-2 hover:text-zinc-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-border-subtle p-4 text-[11px] text-zinc-500">
        <button
          type="button"
          onClick={onOpenWidget}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border-subtle bg-surface-2 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-surface-3"
        >
          <Minimize2 className="h-3.5 w-3.5 text-indigo-400" />
          iOS Widget View
        </button>
        <div>
          <p className="font-medium text-zinc-400">100% Local-First</p>
          <p className="mt-0.5">Bound to 127.0.0.1 only</p>
        </div>
      </div>
    </aside>
  );
}

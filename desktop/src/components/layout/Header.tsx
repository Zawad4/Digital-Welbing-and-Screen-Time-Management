import { StatusBadge } from '../ui/StatusBadge';
import type { ConnectionState, NavRoute } from '../../types';

interface HeaderProps {
  activeRoute: NavRoute;
  connectionState: ConnectionState;
  onRefreshConnection: () => void;
}

const ROUTE_TITLES: Record<NavRoute, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your local digital activity',
  },
  applications: {
    title: 'Applications',
    subtitle: 'Active foreground apps — click any app to see what you viewed inside it',
  },
  background: {
    title: 'Background Apps',
    subtitle: 'Open desktop apps running in the background while you use other apps',
  },
  websites: {
    title: 'Websites',
    subtitle: 'Domain browsing statistics (requires extension)',
  },
  youtube: {
    title: 'YouTube',
    subtitle: 'Individual video watch history',
  },
  timeline: {
    title: 'Timeline',
    subtitle: 'Chronological activity and idle sessions',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Local storage, privacy, and runtime configuration',
  },
};

export function Header({ activeRoute, connectionState, onRefreshConnection }: HeaderProps) {
  const { title, subtitle } = ROUTE_TITLES[activeRoute];

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border-subtle bg-surface-0/80 px-6 backdrop-blur">
      <div>
        <h1 className="text-base font-semibold text-zinc-100">{title}</h1>
        <p className="text-xs text-zinc-500">{subtitle}</p>
      </div>
      <StatusBadge state={connectionState} onRetry={onRefreshConnection} />
    </header>
  );
}

import { AppWindow, Clock, Database, MonitorCheck, PauseCircle } from 'lucide-react';
import { ActivityChart } from '../components/dashboard/ActivityChart';
import { StatCard } from '../components/dashboard/StatCard';
import { TopAppsCard } from '../components/dashboard/TopAppsCard';
import { SampleDataBanner } from '../components/ui/SampleDataBanner';
import { SAMPLE_TOP_APPS, SAMPLE_WEEKLY_ACTIVITY } from '../data/sampleData';
import type { BackendHealth, ConnectionState } from '../types';

interface DashboardPageProps {
  connectionState: ConnectionState;
  health: BackendHealth | null;
  error: string | null;
}

export function DashboardPage({ connectionState, health, error }: DashboardPageProps) {
  return (
    <div className="space-y-6">
      <SampleDataBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active Time"
          value="6h 42m"
          subtitle="Daily foreground duration"
          icon={Clock}
          badge="Sample"
        />
        <StatCard
          label="Idle Time"
          value="1h 08m"
          subtitle="Detected inactive periods"
          icon={PauseCircle}
          badge="Sample"
        />
        <StatCard
          label="Applications"
          value="14"
          subtitle="Unique desktop apps used"
          icon={AppWindow}
          badge="Sample"
        />
        <StatCard
          label="Backend Status"
          value={connectionState === 'connected' ? 'Online' : connectionState === 'checking' ? 'Checking' : 'Offline'}
          subtitle={
            health
              ? `SQLite connected · ${health.table_count} tables`
              : error || 'Waiting for 127.0.0.1:8765'
          }
          icon={health?.database_connected ? Database : MonitorCheck}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ActivityChart data={SAMPLE_WEEKLY_ACTIVITY} />
        </div>
        <div>
          <TopAppsCard items={SAMPLE_TOP_APPS} />
        </div>
      </div>

      <div className="rounded-xl border border-border-subtle bg-surface-1 p-5">
        <h3 className="text-sm font-semibold text-zinc-100">System Connection Details</h3>
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-lg border border-border-subtle bg-surface-2 px-3.5 py-2.5">
            <p className="text-zinc-500">Service</p>
            <p className="mt-0.5 font-mono text-zinc-200">
              {health ? `${health.service} v${health.version}` : 'Not connected'}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface-2 px-3.5 py-2.5">
            <p className="text-zinc-500">Database</p>
            <p className="mt-0.5 font-mono text-zinc-200">
              {health
                ? health.database_connected
                  ? `SQLite OK (${health.table_count} tables)`
                  : 'Disconnected'
                : 'Unknown'}
            </p>
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface-2 px-3.5 py-2.5">
            <p className="text-zinc-500">Last Checked</p>
            <p className="mt-0.5 font-mono text-zinc-200">
              {health ? new Date(health.timestamp).toLocaleTimeString() : '—'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

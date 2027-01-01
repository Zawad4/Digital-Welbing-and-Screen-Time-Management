import { useState } from 'react';
import { AppWindow, Clock, Globe, Settings, Youtube } from 'lucide-react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { useBackendHealth } from './hooks/useBackendHealth';
import { DashboardPage } from './pages/DashboardPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import type { NavRoute } from './types';

export function App() {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const { state, health, error, refresh } = useBackendHealth();

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage connectionState={state} health={health} error={error} />;
      case 'applications':
        return (
          <PlaceholderPage
            title="Applications Monitoring"
            description="Foreground Windows application usage, active window duration, and categorization will appear here once local tracking is implemented."
            icon={AppWindow}
            milestone="Milestone 2"
          />
        );
      case 'websites':
        return (
          <PlaceholderPage
            title="Websites Analytics"
            description="Domain-level browsing history and duration will be populated via the local Chrome Manifest V3 extension."
            icon={Globe}
            milestone="Milestone 3"
          />
        );
      case 'youtube':
        return (
          <PlaceholderPage
            title="YouTube Watch History"
            description="Individual video titles, channels, and watch duration will be tracked locally without any cloud sync."
            icon={Youtube}
            milestone="Milestone 3"
          />
        );
      case 'timeline':
        return (
          <PlaceholderPage
            title="Activity Timeline"
            description="A chronological view of active sessions and idle periods across your day."
            icon={Clock}
            milestone="Milestone 2"
          />
        );
      case 'settings':
        return (
          <PlaceholderPage
            title="Settings & Privacy"
            description="Manage ignored applications, idle thresholds, local SQLite retention, and API token configuration."
            icon={Settings}
            milestone="Milestone 2"
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-0 text-zinc-100">
      <Sidebar activeRoute={activeRoute} onSelect={setActiveRoute} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          activeRoute={activeRoute}
          connectionState={state}
          onRefreshConnection={() => {
            void refresh();
          }}
        />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-7xl">{renderPage()}</div>
        </main>
      </div>
    </div>
  );
}

export default App;

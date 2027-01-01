import { useState } from 'react';
import { Globe, Youtube } from 'lucide-react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { useBackendHealth } from './hooks/useBackendHealth';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { BackgroundAppsPage } from './pages/BackgroundAppsPage';
import { DashboardPage } from './pages/DashboardPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { SettingsPage } from './pages/SettingsPage';
import { TimelinePage } from './pages/TimelinePage';
import { WidgetPage } from './pages/WidgetPage';
import { isTauri, showWidgetWindow } from './services/tauriBridge';
import type { NavRoute } from './types';

export function App() {
  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [widgetMode, setWidgetMode] = useState<boolean>(() => {
    return new URLSearchParams(window.location.search).get('mode') === 'widget';
  });
  const { state, health, error, refresh } = useBackendHealth();

  if (widgetMode) {
    return (
      <WidgetPage
        connectionState={state}
        onExpand={() => setWidgetMode(false)}
      />
    );
  }

  const renderPage = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardPage connectionState={state} health={health} error={error} />;
      case 'applications':
        return <ApplicationsPage />;
      case 'background':
        return <BackgroundAppsPage />;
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
        return <TimelinePage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-surface-0 text-zinc-100">
      <Sidebar
        activeRoute={activeRoute}
        onSelect={setActiveRoute}
        onOpenWidget={() => {
          if (isTauri()) {
            void showWidgetWindow();
          } else {
            setWidgetMode(true);
          }
        }}
      />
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

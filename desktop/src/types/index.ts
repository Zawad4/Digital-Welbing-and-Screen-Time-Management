export type NavRoute =
  | 'dashboard'
  | 'applications'
  | 'websites'
  | 'youtube'
  | 'timeline'
  | 'settings';

export interface BackendHealth {
  status: string;
  service: string;
  version: string;
  database_connected: boolean;
  table_count: number;
  timestamp: string;
}

export type ConnectionState = 'checking' | 'connected' | 'disconnected';

export interface DailyActivityPoint {
  day: string;
  activeHours: number;
  idleHours: number;
}

export interface SampleAppItem {
  name: string;
  category: string;
  duration: string;
  sharePercent: number;
}

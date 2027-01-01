export type NavRoute =
  | 'dashboard'
  | 'applications'
  | 'background'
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

export interface ApplicationItem {
  id: number;
  name: string;
  executable_path: string;
  category: string;
  is_ignored: boolean;
  total_duration_seconds: number;
  session_count: number;
  last_active_at: string | null;
  is_running_background?: boolean;
}

export interface WindowDetailItem {
  window_title: string;
  total_duration_seconds: number;
  session_count: number;
  last_seen_at: string | null;
}

export interface TimelineEvent {
  event_type: 'activity' | 'idle';
  id: number;
  label: string;
  detail: string | null;
  category: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
}

export interface UserSettings {
  tracking_enabled: boolean;
  idle_threshold_seconds: number;
}

import type {
  ApplicationItem,
  BackendHealth,
  TimelineEvent,
  UserSettings,
  WindowDetailItem,
} from '../types';

export const API_BASE_URL =
  import.meta.env.VITE_TRACE_API_URL || 'http://127.0.0.1:8765';

const REQUEST_TIMEOUT_MS = 4000;

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Request failed with HTTP ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function fetchBackendHealth(): Promise<BackendHealth> {
  return requestJson<BackendHealth>('/api/v1/health');
}

export function fetchApplications(limit = 100): Promise<ApplicationItem[]> {
  return requestJson<ApplicationItem[]>(`/api/v1/applications?limit=${limit}`);
}

export function fetchBackgroundApplications(limit = 100): Promise<ApplicationItem[]> {
  return requestJson<ApplicationItem[]>(`/api/v1/applications/background?limit=${limit}`);
}

export function fetchApplicationDetails(
  appId: number,
  limit = 50
): Promise<WindowDetailItem[]> {
  return requestJson<WindowDetailItem[]>(`/api/v1/applications/${appId}/details?limit=${limit}`);
}

export function updateApplication(
  appId: number,
  payload: { category?: string; is_ignored?: boolean }
): Promise<ApplicationItem> {
  return requestJson<ApplicationItem>(`/api/v1/applications/${appId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchTimeline(limit = 100): Promise<TimelineEvent[]> {
  return requestJson<TimelineEvent[]>(`/api/v1/timeline?limit=${limit}`);
}

export function fetchSettings(): Promise<UserSettings> {
  return requestJson<UserSettings>('/api/v1/settings');
}

export function updateSettings(payload: Partial<UserSettings>): Promise<UserSettings> {
  return requestJson<UserSettings>('/api/v1/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

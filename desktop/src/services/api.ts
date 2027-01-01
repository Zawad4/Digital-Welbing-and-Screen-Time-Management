import type { BackendHealth } from '../types';

export const API_BASE_URL =
  import.meta.env.VITE_TRACE_API_URL || 'http://127.0.0.1:8765';

const REQUEST_TIMEOUT_MS = 4000;

export async function fetchBackendHealth(): Promise<BackendHealth> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}/api/v1/health`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Health check failed with HTTP ${response.status}`);
    }

    return (await response.json()) as BackendHealth;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

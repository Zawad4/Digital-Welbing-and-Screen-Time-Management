import { useCallback, useEffect, useState } from 'react';
import { fetchBackendHealth } from '../services/api';
import type { BackendHealth, ConnectionState } from '../types';

const POLL_INTERVAL_MS = 10000;

export interface UseBackendHealthResult {
  state: ConnectionState;
  health: BackendHealth | null;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useBackendHealth(): UseBackendHealthResult {
  const [state, setState] = useState<ConnectionState>('checking');
  const [health, setHealth] = useState<BackendHealth | null>(null);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    try {
      const data = await fetchBackendHealth();
      setHealth(data);
      setError(null);
      setState(data.status === 'ok' ? 'connected' : 'disconnected');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach local backend.';
      setHealth(null);
      setError(message);
      setState('disconnected');
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    const interval = window.setInterval(() => {
      void checkHealth();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [checkHealth]);

  return { state, health, error, refresh: checkHealth };
}

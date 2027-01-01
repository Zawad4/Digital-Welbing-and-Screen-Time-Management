interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauri(): boolean {
  return typeof window !== 'undefined' && typeof window.__TAURI_INTERNALS__?.invoke === 'function';
}

export async function openDashboardWindow(): Promise<void> {
  if (!isTauri()) return;
  await window.__TAURI_INTERNALS__!.invoke('open_dashboard');
}

export async function showWidgetWindow(): Promise<void> {
  if (!isTauri()) return;
  await window.__TAURI_INTERNALS__!.invoke('show_widget');
}

export async function getAutostartEnabled(): Promise<boolean> {
  if (!isTauri()) return false;
  return window.__TAURI_INTERNALS__!.invoke<boolean>('get_autostart');
}

export async function setAutostartEnabled(enabled: boolean): Promise<boolean> {
  if (!isTauri()) return false;
  return window.__TAURI_INTERNALS__!.invoke<boolean>('set_autostart', { enabled });
}

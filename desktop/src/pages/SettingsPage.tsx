import { useEffect, useState } from 'react';
import { Save, ShieldCheck } from 'lucide-react';
import { fetchSettings, updateSettings } from '../services/api';
import {
  getAutostartEnabled,
  isTauri,
  setAutostartEnabled,
} from '../services/tauriBridge';

export function SettingsPage() {
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [idleThreshold, setIdleThreshold] = useState(300);
  const [autostart, setAutostart] = useState(false);
  const [autostartSupported] = useState(() => isTauri());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const data = await fetchSettings();
        setTrackingEnabled(data.tracking_enabled);
        setIdleThreshold(data.idle_threshold_seconds);
        if (autostartSupported) {
          setAutostart(await getAutostartEnabled());
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load settings.');
      } finally {
        setLoading(false);
      }
    })();
  }, [autostartSupported]);

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated = await updateSettings({
        tracking_enabled: trackingEnabled,
        idle_threshold_seconds: idleThreshold,
      });
      setTrackingEnabled(updated.tracking_enabled);
      setIdleThreshold(updated.idle_threshold_seconds);
      if (autostartSupported) {
        setAutostart(await setAutostartEnabled(autostart));
      }
      setMessage('Settings saved locally.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="rounded-xl border border-border-subtle bg-surface-1 p-5 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">Windows Activity Tracking</h3>
            <p className="text-xs text-zinc-500">
              Pause or resume local foreground window and idle tracking.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => setTrackingEnabled((v) => !v)}
            className={`relative h-6 w-11 rounded-full transition ${
              trackingEnabled ? 'bg-indigo-500' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                trackingEnabled ? 'left-5' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        <div className="border-t border-border-subtle pt-5">
          <label className="block text-sm font-semibold text-zinc-100">
            Idle Threshold (seconds)
          </label>
          <p className="mt-0.5 text-xs text-zinc-500">
            Mark session as idle after this many seconds without mouse or keyboard input (30–3600).
          </p>
          <input
            type="number"
            min={30}
            max={3600}
            step={30}
            disabled={loading}
            value={idleThreshold}
            onChange={(e) => setIdleThreshold(Number(e.target.value))}
            className="mt-3 w-40 rounded-lg border border-border-subtle bg-surface-2 px-3 py-2 font-mono text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {autostartSupported && (
          <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-5">
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">Launch at Windows Startup</h3>
              <p className="text-xs text-zinc-500">
                Start the permanent TRACE widget and offline tracker automatically when you sign in.
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => setAutostart((v) => !v)}
              className={`relative h-6 w-11 rounded-full transition ${
                autostart ? 'bg-indigo-500' : 'bg-zinc-700'
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${
                  autostart ? 'left-5' : 'left-0.5'
                }`}
              />
            </button>
          </div>
        )}

        {message && (
          <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {message}
          </p>
        )}
        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-border-subtle pt-4">
          <button
            type="button"
            disabled={loading || saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-200/90">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <p>
          <strong>Privacy Guarantee:</strong> TRACE binds only to <code>127.0.0.1</code> and stores
          data locally in SQLite. It never collects keystrokes, screenshots, passwords, or form
          contents.
        </p>
      </div>
    </div>
  );
}

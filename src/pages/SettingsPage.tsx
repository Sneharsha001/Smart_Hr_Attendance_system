import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Sun,
  Moon,
  Monitor,
  Clock,
  Heart,
  Activity,
  Wifi,
  WifiOff,
  Loader2,
  RefreshCw,
  Info,
  AlertTriangle,
  Shield,
} from 'lucide-react';
import { usePrefs } from '@/lib/prefs';
import { api } from '@/lib/api';
import type { HealthResponse } from '@/lib/types';
import { Card, Segmented, Button, Badge } from '@/components/ui';

type HealthState = 'idle' | 'connecting' | 'connected' | 'disconnected' | 'network' | 'unavailable';

export function SettingsPage() {
  const { theme, toggleTheme, density, setDensity, timeFormat, setTimeFormat } = usePrefs();
  const [healthState, setHealthState] = useState<HealthState>('idle');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const checkHealth = useCallback(() => {
    setHealthState('connecting');
    setHealthError(null);
    api
      .health()
      .then((r) => {
        setHealth(r);
        setHealthState(r.status === 'ok' ? 'connected' : r.status === 'degraded' ? 'connected' : 'disconnected');
      })
      .catch((err) => {
        setHealth(null);
        const msg = err?.error || String(err?.message || '');
        if (/Failed to fetch|NetworkError|fetch/i.test(msg)) {
          setHealthState('network');
          setHealthError('Browser could not reach the API. Check CORS or network.');
        } else if (err?.status === 503 || err?.status === 502) {
          setHealthState('unavailable');
          setHealthError('Server is temporarily unavailable.');
        } else {
          setHealthState('disconnected');
          setHealthError(msg || 'Unexpected error from server.');
        }
      });
  }, []);

  useEffect(() => {
    checkHealth();
    timer.current = setInterval(checkHealth, 30000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [checkHealth]);

  const healthMeta: Record<HealthState, { label: string; color: string; icon: typeof Heart }> = {
    idle: { label: 'Not checked', color: 'var(--text-muted)', icon: Heart },
    connecting: { label: 'Connecting…', color: 'var(--info-500)', icon: Loader2 },
    connected: { label: 'Connected', color: 'var(--accent-500)', icon: Wifi },
    disconnected: { label: 'Disconnected', color: 'var(--danger-500)', icon: WifiOff },
    network: { label: 'Network error', color: 'var(--danger-500)', icon: WifiOff },
    unavailable: { label: 'Server unavailable', color: 'var(--warn-500)', icon: AlertTriangle },
  };

  const hm = healthMeta[healthState];
  const HealthIcon = hm.icon;

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Appearance */}
      <Card className="p-6 anim-rise-sm">
        <div className="flex items-center gap-2 mb-5">
          <Monitor size={18} className="text-muted" />
          <h3 className="text-h3 font-bold">Appearance</h3>
        </div>

        <div className="space-y-5">
          <Row label="Theme" hint="Switch between light and dark. Saved automatically.">
            <Button variant="soft" icon={theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />} onClick={toggleTheme}>
              {theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
            </Button>
          </Row>

          <Row label="Density" hint="Compact tightens table row and cell padding.">
            <Segmented
              options={[
                { label: 'Comfortable', value: 'comfortable' as const },
                { label: 'Compact', value: 'compact' as const },
              ]}
              value={density}
              onChange={(v) => setDensity(v)}
            />
          </Row>

          <Row label="Time format" hint="Affects punch times across the app.">
            <Segmented
              options={[
                { label: '24h', value: '24h' as const },
                { label: '12h', value: '12h' as const },
              ]}
              value={timeFormat}
              onChange={(v) => setTimeFormat(v)}
            />
          </Row>
        </div>
      </Card>

      {/* API health */}
      <Card className="p-6 anim-rise-sm">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-muted" />
            <h3 className="text-h3 font-bold">API health</h3>
          </div>
          <Button variant="ghost" icon={<RefreshCw size={15} />} onClick={checkHealth} loading={healthState === 'connecting'}>
            Refresh
          </Button>
        </div>

        <div
          className="flex items-center gap-3 p-4 rounded-xl"
          style={{ background: 'var(--surface-2)' }}
        >
          <div
            className="grid place-items-center w-10 h-10 rounded-xl shrink-0"
            style={{ background: `${hm.color}1f`, color: hm.color }}
          >
            <HealthIcon size={20} className={healthState === 'connecting' ? 'anim-spin' : ''} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="font-semibold">{hm.label}</p>
              <span
                className="w-2 h-2 rounded-full"
                style={{
                  background: hm.color,
                  animation: healthState === 'connected' ? 'pulse-ring 2s infinite' : undefined,
                }}
              />
            </div>
            {health && (
              <p className="text-xs text-muted mt-0.5 font-mono">
                {health.service ?? 'pulshr-api'} v{health.version ?? '—'}
                {health.timestamp ? ` · ${new Date(health.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}` : ''}
              </p>
            )}
            {healthError && <p className="text-xs mt-0.5" style={{ color: 'var(--danger-600)' }}>{healthError}</p>}
          </div>
          {health && (
            <Badge tone={health.status === 'ok' ? 'success' : health.status === 'degraded' ? 'warn' : 'danger'}>
              {health.status}
            </Badge>
          )}
        </div>

        <p className="text-xs text-faint mt-3 flex items-start gap-1.5">
          <Info size={13} className="mt-0.5 shrink-0" />
          <span>Auto-refreshes every 30 seconds. Health is read from the <span className="font-mono">/health</span> endpoint.</span>
        </p>
      </Card>

      {/* About */}
      <Card className="p-6 anim-rise-sm">
        <div className="flex items-center gap-2 mb-5">
          <Info size={18} className="text-muted" />
          <h3 className="text-h3 font-bold">About</h3>
        </div>
        <dl className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <dt className="text-muted">Application</dt>
            <dd className="font-semibold">PulseHR — Smart Attendance</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Frontend</dt>
            <dd className="font-mono text-xs">React 18 · Vite · TypeScript</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Backend</dt>
            <dd className="font-mono text-xs">FastAPI · MongoDB Atlas</dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">Data mode</dt>
            <dd>
              <Badge tone="info">Illustrative mock</Badge>
            </dd>
          </div>
        </dl>
        <p className="text-xs text-faint mt-4 flex items-start gap-1.5">
          <Shield size={13} className="mt-0.5 shrink-0" />
          <span>Connect your FastAPI backend by setting <span className="font-mono">VITE_API_BASE</span> in the environment. No credentials are stored in the browser.</span>
        </p>
      </Card>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="font-semibold text-sm">{label}</p>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

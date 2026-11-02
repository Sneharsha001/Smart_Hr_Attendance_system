import { ReactNode } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface KpiProps {
  label: string;
  value: ReactNode;
  unit?: string;
  icon: ReactNode;
  tone?: 'brand' | 'accent' | 'warn' | 'danger' | 'info';
  delta?: { value: string; direction: 'up' | 'down' | 'flat'; good?: boolean };
  sub?: string;
  spark?: number[];
  loading?: boolean;
}

const toneMap = {
  brand: { fg: 'var(--brand-500)', bg: 'rgba(99,102,241,0.12)' },
  accent: { fg: 'var(--accent-500)', bg: 'rgba(16,185,129,0.12)' },
  warn: { fg: 'var(--warn-500)', bg: 'rgba(245,158,11,0.12)' },
  danger: { fg: 'var(--danger-500)', bg: 'rgba(239,68,68,0.1)' },
  info: { fg: 'var(--info-500)', bg: 'rgba(14,165,233,0.12)' },
};

export function KpiCard({ label, value, unit, icon, tone = 'brand', delta, sub, loading }: KpiProps) {
  const t = toneMap[tone];
  if (loading) {
    return (
      <div className="card p-5">
        <div className="skeleton h-4 w-24 mb-3" />
        <div className="skeleton h-8 w-20 mb-2" />
        <div className="skeleton h-3 w-32" />
      </div>
    );
  }
  return (
    <div className="card card-hover p-5 anim-rise-sm overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
          <p className="mt-2 text-3xl font-extrabold leading-none tracking-tight">
            {value}
            {unit && <span className="text-base font-semibold text-muted ml-1">{unit}</span>}
          </p>
        </div>
        <div
          className="grid place-items-center w-10 h-10 rounded-xl shrink-0"
          style={{ background: t.bg, color: t.fg }}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 text-xs">
        {delta && (
          <span
            className="inline-flex items-center gap-1 font-semibold"
            style={{
              color: delta.good ? 'var(--accent-600)' : delta.direction === 'flat' ? 'var(--text-muted)' : 'var(--danger-600)',
            }}
          >
            {delta.direction === 'up' ? (
              <TrendingUp size={13} />
            ) : delta.direction === 'down' ? (
              <TrendingDown size={13} />
            ) : (
              <Minus size={13} />
            )}
            {delta.value}
          </span>
        )}
        {sub && <span className="text-muted truncate">{sub}</span>}
      </div>
    </div>
  );
}

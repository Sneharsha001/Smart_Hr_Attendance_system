import { useId, useMemo, useState } from 'react';

// ============================================================
// Lightweight, dependency-free SVG charts
// Custom built, theme-aware, animated, accessible
// ============================================================

const AXIS_COLOR = 'var(--text-faint)';
const GRID_COLOR = 'var(--border)';

function useDims(w: number, h: number) {
  const padL = 44;
  const padR = 14;
  const padT = 14;
  const padB = 28;
  return { padL, padR, padT, padB, iw: w - padL - padR, ih: h - padT - padB };
}

interface LineSeries {
  name: string;
  color: string;
  points: (number | null)[];
  dashed?: boolean;
  area?: boolean;
}

// ---------------- LineChart ----------------
export function LineChart({
  series,
  labels,
  width = 720,
  height = 260,
  yUnit = '',
  yMax,
  yMin = 0,
  formatY = (v: number) => v.toFixed(0),
  formatX = (i: number, labels: string[]) => labels[i] ?? '',
}: {
  series: LineSeries[];
  labels: string[];
  width?: number;
  height?: number;
  yUnit?: string;
  yMax?: number;
  yMin?: number;
  formatY?: (v: number) => string;
  formatX?: (i: number, labels: string[]) => string;
}) {
  const gid = useId().replace(/:/g, '');
  const { padL, padR, padT, padB, iw, ih } = useDims(width, height);
  const [hover, setHover] = useState<number | null>(null);

  const allVals = series.flatMap((s) => s.points.filter((p): p is number => p !== null));
  const maxV = yMax ?? Math.max(1, ...allVals);
  const minV = yMin;
  const range = maxV - minV || 1;

  const x = (i: number) => padL + (labels.length <= 1 ? iw / 2 : (i / (labels.length - 1)) * iw);
  const y = (v: number) => padT + ih - ((v - minV) / range) * ih;

  const ticks = useMemo(() => {
    const t: number[] = [];
    const steps = 4;
    for (let i = 0; i <= steps; i++) t.push(minV + (range * i) / steps);
    return t;
  }, [minV, range]);

  const xTickEvery = Math.max(1, Math.ceil(labels.length / 8));

  const pathFor = (pts: (number | null)[]) => {
    let d = '';
    let pen = false;
    pts.forEach((p, i) => {
      if (p === null) {
        pen = false;
        return;
      }
      const px = x(i);
      const py = y(p);
      if (!pen) {
        d += `M ${px} ${py}`;
        pen = true;
      } else {
        d += ` L ${px} ${py}`;
      }
    });
    return d;
  };

  const areaFor = (pts: (number | null)[]) => {
    let d = '';
    let started = false;
    let lastX = 0;
    pts.forEach((p, i) => {
      if (p === null) {
        if (started) {
          d += ` L ${lastX} ${padT + ih} Z`;
          started = false;
        }
        return;
      }
      const px = x(i);
      const py = y(p);
      if (!started) {
        d += `M ${px} ${padT + ih} L ${px} ${py}`;
        started = true;
      } else {
        d += ` L ${px} ${py}`;
      }
      lastX = px;
    });
    if (started) d += ` L ${lastX} ${padT + ih} Z`;
    return d;
  };

  return (
    <div className="relative w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="auto" role="img">
        <defs>
          {series.map((s, si) => (
            <linearGradient key={si} id={`${gid}-area-${si}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {/* grid + y ticks */}
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={padL + iw} y1={y(t)} y2={y(t)} stroke={GRID_COLOR} strokeWidth="1" />
            <text x={padL - 8} y={y(t) + 3} textAnchor="end" fontSize="10" fill={AXIS_COLOR} fontFamily="var(--font-mono)">
              {formatY(t)}
            </text>
          </g>
        ))}
        {/* x ticks */}
        {labels.map((_, i) =>
          i % xTickEvery === 0 || i === labels.length - 1 ? (
            <text
              key={i}
              x={x(i)}
              y={padT + ih + 16}
              textAnchor="middle"
              fontSize="10"
              fill={AXIS_COLOR}
              fontFamily="var(--font-mono)"
            >
              {formatX(i, labels)}
            </text>
          ) : null
        )}
        {/* areas */}
        {series.map((s, si) =>
          s.area ? (
            <path key={`a${si}`} d={areaFor(s.points)} fill={`url(#${gid}-area-${si})`} opacity={0.9} />
          ) : null
        )}
        {/* lines */}
        {series.map((s, si) => (
          <path
            key={`l${si}`}
            d={pathFor(s.points)}
            fill="none"
            stroke={s.color}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={s.dashed ? '5 5' : undefined}
            style={{ filter: hover === null ? 'none' : 'none' }}
          />
        ))}
        {/* hover layer */}
        <rect
          x={padL}
          y={padT}
          width={iw}
          height={ih}
          fill="transparent"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const rect = (e.target as SVGRectElement).getBoundingClientRect();
            const relX = ((e.clientX - rect.left) / rect.width) * iw;
            const idx = Math.round((relX / iw) * (labels.length - 1));
            setHover(Math.max(0, Math.min(labels.length - 1, idx)));
          }}
        />
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={padT} y2={padT + ih} stroke="var(--text-faint)" strokeWidth="1" strokeDasharray="3 3" />
            {series.map((s, si) => {
              const v = s.points[hover];
              if (v === null) return null;
              return (
                <circle key={si} cx={x(hover)} cy={y(v)} r="4" fill={s.color} stroke="var(--surface)" strokeWidth="2" />
              );
            })}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div
          className="absolute pointer-events-none surface px-3 py-2 text-xs"
          style={{
            left: `${(x(hover) / width) * 100}%`,
            top: 4,
            transform: 'translateX(-50%)',
            boxShadow: 'var(--shadow-md)',
            whiteSpace: 'nowrap',
          }}
        >
          <p className="font-semibold mb-1">{labels[hover]}</p>
          {series.map((s, si) => {
            const v = s.points[hover];
            return (
              <p key={si} className="flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full" style={{ background: s.color }} />
                <span className="text-muted">{s.name}:</span>
                <span className="font-mono font-semibold">{v === null ? '—' : `${formatY(v)}${yUnit}`}</span>
              </p>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ---------------- BarChart ----------------
export function BarChart({
  data,
  width = 720,
  height = 260,
  formatY = (v: number) => v.toFixed(0),
  color = 'var(--brand-500)',
  highlightAbove,
  formatLabel,
}: {
  data: { label: string; value: number; sub?: string }[];
  width?: number;
  height?: number;
  formatY?: (v: number) => string;
  color?: string;
  highlightAbove?: number;
  formatLabel?: (label: string) => string;
}) {
  const gid = useId().replace(/:/g, '');
  const { padL, padR, padT, padB, iw, ih } = useDims(width, height);
  const [hover, setHover] = useState<number | null>(null);
  const maxV = Math.max(1, ...data.map((d) => d.value));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => maxV * t);
  const bandW = iw / data.length;
  const barW = Math.min(38, bandW * 0.62);

  return (
    <div className="relative w-full overflow-hidden">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="auto" role="img">
        <defs>
          <linearGradient id={`${gid}-bar`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.95" />
            <stop offset="100%" stopColor={color} stopOpacity="0.5" />
          </linearGradient>
        </defs>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={padL} x2={padL + iw} y1={padT + ih - (t / maxV) * ih} y2={padT + ih - (t / maxV) * ih} stroke={GRID_COLOR} strokeWidth="1" />
            <text x={padL - 8} y={padT + ih - (t / maxV) * ih + 3} textAnchor="end" fontSize="10" fill={AXIS_COLOR} fontFamily="var(--font-mono)">
              {formatY(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = padL + bandW * i + bandW / 2;
          const h = (d.value / maxV) * ih;
          const isHigh = highlightAbove !== undefined && d.value >= highlightAbove;
          return (
            <g
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              style={{ cursor: 'pointer' }}
            >
              <rect
                x={cx - barW / 2}
                y={padT + ih - h}
                width={barW}
                height={h}
                rx="5"
                fill={isHigh ? 'var(--warn-500)' : `url(#${gid}-bar)`}
                style={{ transformOrigin: `${cx}px ${padT + ih}px`, animation: 'grow-bar 0.6s var(--ease) both', animationDelay: `${i * 0.03}s` }}
                opacity={hover === null || hover === i ? 1 : 0.55}
              />
              <text x={cx} y={padT + ih + 16} textAnchor="middle" fontSize="10" fill={AXIS_COLOR} fontFamily="var(--font-mono)">
                {formatLabel ? formatLabel(d.label) : d.label}
              </text>
            </g>
          );
        })}
      </svg>
      {hover !== null && data[hover] && (
        <div
          className="absolute pointer-events-none surface px-3 py-2 text-xs"
          style={{
            left: `${((padL + bandW * hover + bandW / 2) / width) * 100}%`,
            top: 4,
            transform: 'translateX(-50%)',
            boxShadow: 'var(--shadow-md)',
            whiteSpace: 'nowrap',
          }}
        >
          <p className="font-semibold mb-0.5">{data[hover].label}</p>
          {data[hover].sub && <p className="text-muted text-[10px] mb-0.5">{data[hover].sub}</p>}
          <p className="font-mono font-semibold">{formatY(data[hover].value)}</p>
        </div>
      )}
    </div>
  );
}

// ---------------- DonutChart ----------------
export function DonutChart({
  data,
  size = 180,
  thickness = 22,
  centerLabel,
  centerSub,
}: {
  data: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex items-center gap-5 flex-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={thickness} />
        {data.map((d, i) => {
          const len = (d.value / total) * circ;
          const seg = (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={thickness}
              strokeDasharray={`${len} ${circ - len}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              transform={`rotate(-90 ${cx} ${cy})`}
              style={{ animation: 'fade-in 0.6s var(--ease) both', animationDelay: `${i * 0.08}s` }}
            />
          );
          offset += len;
          return seg;
        })}
        {centerLabel && (
          <text x={cx} y={cy - 2} textAnchor="middle" fontSize="26" fontWeight="700" fill="var(--text)" fontFamily="var(--font-sans)">
            {centerLabel}
          </text>
        )}
        {centerSub && (
          <text x={cx} y={cy + 16} textAnchor="middle" fontSize="11" fill="var(--text-muted)" fontFamily="var(--font-sans)">
            {centerSub}
          </text>
        )}
      </svg>
      <ul className="space-y-1.5 min-w-0">
        {data.map((d, i) => (
          <li key={i} className="flex items-center gap-2 text-sm">
            <span className="inline-block w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: d.color }} />
            <span className="text-muted truncate">{d.label}</span>
            <span className="font-mono font-semibold ml-auto pl-3">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------- Sparkline ----------------
export function Sparkline({
  points,
  color = 'var(--brand-500)',
  width = 120,
  height = 36,
}: {
  points: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (points.length === 0) return null;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const range = max - min || 1;
  const x = (i: number) => (i / (points.length - 1 || 1)) * width;
  const y = (v: number) => height - ((v - min) / range) * (height - 4) - 2;
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p)}`).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="overflow-visible">
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(points.length - 1)} cy={y(points[points.length - 1])} r="2.5" fill={color} />
    </svg>
  );
}

// ---------------- HorizontalBars ----------------
export function HorizontalBars({
  data,
  formatValue = (v: number) => v.toFixed(0),
  color = 'var(--brand-500)',
}: {
  data: { label: string; value: number; sub?: string }[];
  formatValue?: (v: number) => string;
  color?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={i} className="anim-rise-sm" style={{ animationDelay: `${i * 0.04}s` }}>
          <div className="flex items-center justify-between text-sm mb-1">
            <span className="font-medium truncate">{d.label}</span>
            <span className="font-mono font-semibold text-muted">{formatValue(d.value)}</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--surface-3)' }}>
            <div
              className="h-full rounded-full"
              style={{
                width: `${(d.value / max) * 100}%`,
                background: `linear-gradient(90deg, ${color}, ${color}cc)`,
                animation: 'grow-bar 0.7s var(--ease) both',
                animationDelay: `${i * 0.05}s`,
                transformOrigin: 'left center',
              }}
            />
          </div>
          {d.sub && <p className="text-xs text-faint mt-0.5">{d.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

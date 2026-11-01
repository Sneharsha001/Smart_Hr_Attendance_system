import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Stethoscope,
  Database,
  Search,
  Copy,
  ChevronDown,
  ChevronRight,
  Info,
  Terminal,
  Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useDepartments } from '@/lib/hooks';
import type { ExplainResponse, ExplainEndpoint } from '@/lib/types';
import {
  Card,
  Field,
  TextInput,
  Select,
  Button,
  CopyButton,
  Skeleton,
  ErrorState,
  Badge,
} from '@/components/ui';
import { currentMonthISO, todayISO, dateMinusDays } from '@/lib/format';

const ENDPOINTS: { value: ExplainEndpoint; label: string; collection: string; desc: string }[] = [
  { value: 'attendance_list', label: 'attendance_list', collection: 'attendance', desc: 'Paginated attendance records with filters' },
  { value: 'employee_monthly', label: 'employee_monthly', collection: 'attendance', desc: 'Monthly rollup for a single employee' },
  { value: 'department_summary', label: 'department_summary', collection: 'attendance', desc: 'Department-level monthly aggregates' },
  { value: 'late_leaderboard', label: 'late_leaderboard', collection: 'attendance', desc: 'Ranked late arrivals with competition ranking' },
  { value: 'department_trend', label: 'department_trend', collection: 'attendance', desc: 'Daily attendance rate trend for a department' },
];

type ParamDef = { key: string; label: string; type: 'text' | 'number' | 'date' | 'month' | 'select-dept' | 'select-status'; required?: boolean; default?: string };

const PARAMS: Record<ExplainEndpoint, ParamDef[]> = {
  attendance_list: [
    { key: 'emp_code', label: 'Employee code', type: 'text' },
    { key: 'date_from', label: 'Date from', type: 'date' },
    { key: 'date_to', label: 'Date to', type: 'date' },
    { key: 'status', label: 'Status', type: 'select-status' },
    { key: 'page', label: 'Page', type: 'number', default: '1' },
    { key: 'page_size', label: 'Page size', type: 'number', default: '20' },
  ],
  employee_monthly: [
    { key: 'emp_code', label: 'Employee code', type: 'text', required: true, default: 'EMP1001' },
    { key: 'month', label: 'Month', type: 'month', required: true, default: currentMonthISO() },
  ],
  department_summary: [
    { key: 'month', label: 'Month', type: 'month', required: true, default: currentMonthISO() },
    { key: 'department', label: 'Department', type: 'select-dept' },
  ],
  late_leaderboard: [
    { key: 'month', label: 'Month', type: 'month', required: true, default: currentMonthISO() },
    { key: 'limit', label: 'Limit', type: 'number', default: '10' },
    { key: 'department', label: 'Department', type: 'select-dept' },
  ],
  department_trend: [
    { key: 'department', label: 'Department', type: 'select-dept', required: true, default: 'Engineering' },
    { key: 'from', label: 'From date', type: 'date', required: true, default: dateMinusDays(29) },
    { key: 'to', label: 'To date', type: 'date', required: true, default: todayISO() },
  ],
};

export function AdminDiagnosticsPage() {
  const { departments } = useDepartments();
  const [endpoint, setEndpoint] = useState<ExplainEndpoint>('attendance_list');
  const [params, setParams] = useState<Record<string, string>>({});
  const [data, setData] = useState<ExplainResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(['queryPlanner']));

  const paramDefs = PARAMS[endpoint];

  useEffect(() => {
    const defaults: Record<string, string> = {};
    paramDefs.forEach((p) => {
      if (p.default !== undefined) defaults[p.key] = p.default;
    });
    setParams(defaults);
  }, [endpoint]); // eslint-disable-line

  const load = useCallback(() => {
    const requiredMissing = paramDefs.filter((p) => p.required && !params[p.key]?.trim());
    if (requiredMissing.length > 0) {
      setError(`Missing required: ${requiredMissing.map((p) => p.label).join(', ')}`);
      return;
    }
    setLoading(true);
    setError(null);
    const query: Record<string, unknown> = {};
    paramDefs.forEach((p) => {
      const v = params[p.key]?.trim();
      if (v) {
        query[p.key] = p.type === 'number' ? Number(v) : v;
      }
    });
    api
      .explain(endpoint, query)
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Explain request failed');
        setLoading(false);
      });
  }, [endpoint, params, paramDefs]);

  useEffect(() => {
    load();
  }, [load]);

  const jsonText = useMemo(() => (data ? JSON.stringify(data, null, 2) : ''), [data]);

  const toggle = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <div className="space-y-5">
      {/* Security note */}
      <div
        className="flex items-start gap-3 p-4 rounded-xl text-sm"
        style={{ background: 'var(--warn-50)', color: 'var(--warn-600)', border: '1px solid var(--warn-100)' }}
      >
        <Info size={16} className="mt-0.5 shrink-0" />
        <p>
          The <span className="font-mono font-semibold">/admin/explain/*</span> endpoints are publicly accessible in the current backend configuration. This is a known security limitation — restrict access before production.
        </p>
      </div>

      {/* Endpoint selector */}
      <Card className="p-4 anim-fade">
        <Field label="Endpoint">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-1">
            {ENDPOINTS.map((e) => {
              const active = endpoint === e.value;
              return (
                <button
                  key={e.value}
                  onClick={() => setEndpoint(e.value)}
                  className={`text-left p-3 rounded-xl border transition-all ${active ? '' : 'opacity-70 hover:opacity-100'}`}
                  style={{
                    borderColor: active ? 'var(--brand-500)' : 'var(--border)',
                    background: active ? 'rgba(79,70,229,0.06)' : 'var(--surface-2)',
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Terminal size={14} style={{ color: active ? 'var(--brand-600)' : 'var(--text-muted)' }} />
                    <span className="font-mono text-xs font-bold">{e.label}</span>
                  </div>
                  <p className="text-xs text-muted leading-snug">{e.desc}</p>
                </button>
              );
            })}
          </div>
        </Field>
      </Card>

      {/* Params form */}
      <Card className="p-5 anim-rise-sm">
        <div className="flex items-center gap-2 mb-4">
          <Search size={16} className="text-muted" />
          <h3 className="text-sm font-bold uppercase tracking-wider">Parameters</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {paramDefs.map((p) => (
            <Field key={p.key} label={p.label} required={p.required}>
              {p.type === 'select-dept' ? (
                <Select value={params[p.key] ?? ''} onChange={(e) => setParams((s) => ({ ...s, [p.key]: e.target.value }))}>
                  <option value="">All / any</option>
                  {(departments.length > 0 ? departments : ['Engineering']).map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </Select>
              ) : p.type === 'select-status' ? (
                <Select value={params[p.key] ?? ''} onChange={(e) => setParams((s) => ({ ...s, [p.key]: e.target.value }))}>
                  <option value="">All</option>
                  <option value="PRESENT">Present</option>
                  <option value="WFH">WFH</option>
                  <option value="ON_DUTY">On Duty</option>
                  <option value="ABSENT">Absent</option>
                  <option value="LEAVE">Leave</option>
                </Select>
              ) : (
                <TextInput
                  type={p.type === 'month' ? 'month' : p.type === 'date' ? 'date' : p.type === 'number' ? 'number' : 'text'}
                  value={params[p.key] ?? ''}
                  onChange={(e) => setParams((s) => ({ ...s, [p.key]: e.target.value }))}
                  placeholder={p.default ?? ''}
                />
              )}
            </Field>
          ))}
        </div>
        <div className="flex items-center gap-2 mt-4">
          <Button variant="primary" icon={<Zap size={15} />} loading={loading} onClick={load}>
            Run explain
          </Button>
        </div>
        {error && (
          <div className="mt-3 text-sm" style={{ color: 'var(--danger-600)' }}>
            {error}
          </div>
        )}
      </Card>

      {/* Result */}
      <Card className="overflow-hidden anim-fade">
        <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2">
            <Database size={16} className="text-muted" />
            <h3 className="text-sm font-bold uppercase tracking-wider">Explain result</h3>
          </div>
          {data && <CopyButton text={jsonText} label="Copy JSON" />}
        </div>

        {loading && (
          <div className="p-6 space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-5 w-72" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}

        {!loading && error && !data && (
          <div className="p-6"><ErrorState message={error} onRetry={load} /></div>
        )}

        {!loading && data && (
          <div className="p-5 space-y-4">
            {/* Meta */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <MetaItem label="Endpoint" value={data.endpoint} />
              <MetaItem label="Collection" value={data.collection} icon={<Database size={12} />} />
              <MetaItem label="Index" value={(data.explain as any)?.queryPlanner?.indexUsed ?? '—'} />
            </div>

            {/* Query params echo */}
            <div className="surface-2 p-3.5 rounded-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Query parameters</p>
              <pre className="text-xs font-mono overflow-x-auto" style={{ color: 'var(--text)' }}>
                {JSON.stringify(data.query, null, 2)}
              </pre>
            </div>

            {/* Explain JSON — expandable sections */}
            <div className="surface-2 rounded-xl overflow-hidden">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted px-4 pt-3 pb-2">Explain plan</p>
              <div className="px-2 pb-3">
                {Object.entries(data.explain).map(([key, val]) => (
                  <ExplainNode
                    key={key}
                    name={key}
                    value={val}
                    depth={0}
                    expanded={expanded}
                    onToggle={toggle}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function MetaItem({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="surface-2 p-3 rounded-xl">
      <p className="text-xs text-muted uppercase tracking-wider mb-1">{label}</p>
      <p className="font-mono text-sm font-semibold flex items-center gap-1.5">
        {icon}
        {value}
      </p>
    </div>
  );
}

function ExplainNode({
  name,
  value,
  depth,
  expanded,
  onToggle,
}: {
  name: string;
  value: unknown;
  depth: number;
  expanded: Set<string>;
  onToggle: (key: string) => void;
}) {
  const path = `${depth}-${name}`;
  const isObj = value !== null && typeof value === 'object';
  const isOpen = expanded.has(path);

  if (!isObj) {
    return (
      <div className="flex items-start gap-2 py-0.5 text-xs font-mono" style={{ paddingLeft: depth * 16 }}>
        <span className="text-muted shrink-0">{name}:</span>
        <span className="font-semibold" style={{ color: typeof value === 'string' ? 'var(--accent-600)' : typeof value === 'number' ? 'var(--info-600)' : 'var(--text)' }}>
          {JSON.stringify(value)}
        </span>
      </div>
    );
  }

  const entries = Object.entries(value as Record<string, unknown>);

  return (
    <div style={{ paddingLeft: depth * 16 }}>
      <button
        onClick={() => onToggle(path)}
        className="flex items-center gap-1.5 py-0.5 text-xs font-mono font-semibold w-full text-left hover:opacity-80"
      >
        {isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        <span style={{ color: 'var(--brand-600)' }}>{name}</span>
        <span className="text-faint">{'{'}{entries.length}{'}'}</span>
      </button>
      {isOpen && (
        <div className="border-l ml-1.5 pl-2" style={{ borderColor: 'var(--border)' }}>
          {entries.map(([k, v]) => (
            <ExplainNode key={k} name={k} value={v} depth={depth + 1} expanded={expanded} onToggle={onToggle} />
          ))}
        </div>
      )}
    </div>
  );
}

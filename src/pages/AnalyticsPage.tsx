import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Users,
  Building2,
  Timer,
  TrendingUp,
  Trophy,
  CalendarDays,
  Hash,
  ChevronRight,
  Info,
  Crown,
  Clock,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAllEmployees, useDepartments } from '@/lib/hooks';
import {
  fmtHours,
  fmtMinutes,
  fmtNumber,
  fmtPct,
  fmtDateShort,
  currentMonthISO,
  todayISO,
  dateMinusDays,
} from '@/lib/format';
import type {
  EmployeeMonthly,
  DepartmentSummaryResponse,
  LateLeaderResponse,
  TrendResponse,
  TrendPoint,
} from '@/lib/types';
import {
  Card,
  Field,
  TextInput,
  Select,
  Segmented,
  Skeleton,
  ErrorState,
  EmptyState,
  StatusBadge,
  Badge,
} from '@/components/ui';
import { LineChart, BarChart, HorizontalBars } from '@/components/charts';

type Tab = 'monthly' | 'department' | 'leaderboard' | 'trend';

const MONTHS_BACK: { label: string; value: string }[] = (() => {
  const arr: { label: string; value: string }[] = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    arr.push({ label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }), value: v });
  }
  return arr;
})();

export function AnalyticsPage() {
  const [tab, setTab] = useState<Tab>('monthly');

  const tabs: { label: string; value: Tab; icon: typeof Users }[] = [
    { label: 'Employee Monthly', value: 'monthly', icon: Users },
    { label: 'Department Summary', value: 'department', icon: Building2 },
    { label: 'Late Leaderboard', value: 'leaderboard', icon: Trophy },
    { label: 'Department Trend', value: 'trend', icon: TrendingUp },
  ];

  return (
    <div className="space-y-5">
      <Card className="p-2 anim-fade">
        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.value;
            return (
              <button
                key={t.value}
                onClick={() => setTab(t.value)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm whitespace-nowrap transition-all ${
                  active ? '' : 'text-muted hover:text-text'
                }`}
                style={
                  active
                    ? { background: 'var(--surface-3)', color: 'var(--text)', boxShadow: 'var(--shadow-sm)' }
                    : undefined
                }
              >
                <Icon size={16} />
                {t.label}
              </button>
            );
          })}
        </div>
      </Card>

      {tab === 'monthly' && <EmployeeMonthlySection />}
      {tab === 'department' && <DepartmentSummarySection />}
      {tab === 'leaderboard' && <LateLeaderboardSection />}
      {tab === 'trend' && <DepartmentTrendSection />}
    </div>
  );
}

// ============ Employee Monthly ============
function EmployeeMonthlySection() {
  const { employees, loading: empLoading } = useAllEmployees();
  const [empCode, setEmpCode] = useState('');
  const [month, setMonth] = useState(currentMonthISO());
  const [data, setData] = useState<EmployeeMonthly | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (employees.length > 0 && !empCode) {
      setEmpCode(employees[0].emp_code);
    }
  }, [employees, empCode]);

  const load = useCallback(() => {
    if (!empCode) return;
    setLoading(true);
    setError(null);
    api
      .employeeMonthly(empCode, month)
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Failed to load monthly data');
        setLoading(false);
      });
  }, [empCode, month]);

  useEffect(() => {
    load();
  }, [load]);

  const emp = employees.find((e) => e.emp_code === empCode);

  const statCards = useMemo(() => {
    if (!data) return [];
    return [
      { label: 'Working Days', value: fmtNumber(data.working_days), tone: 'brand' as const },
      { label: 'Present Days', value: fmtNumber(data.present_days), tone: 'accent' as const },
      {
        label: 'Attendance %',
        value: data.working_days === 0 ? '—' : fmtPct(data.attendance_pct),
        tone: 'info' as const,
      },
      { label: 'Leave Days', value: fmtNumber(data.leave_days), tone: 'warn' as const },
      { label: 'Late Count', value: fmtNumber(data.late_count), tone: 'danger' as const },
      {
        label: 'Total Late',
        value: fmtMinutes(data.total_late_minutes),
        tone: 'danger' as const,
      },
      {
        label: 'Total Overtime',
        value: fmtMinutes(data.total_overtime_minutes),
        tone: 'accent' as const,
      },
      { label: 'Half Days', value: fmtNumber(data.half_days ?? 0), tone: 'warn' as const },
    ];
  }, [data]);

  const toneMap: Record<string, { bg: string; fg: string }> = {
    brand: { bg: 'rgba(79,70,229,0.12)', fg: 'var(--brand-600)' },
    accent: { bg: 'rgba(16,185,129,0.12)', fg: 'var(--accent-600)' },
    info: { bg: 'rgba(14,165,233,0.12)', fg: 'var(--info-600)' },
    warn: { bg: 'rgba(245,158,11,0.12)', fg: 'var(--warn-600)' },
    danger: { bg: 'rgba(244,63,94,0.12)', fg: 'var(--danger-600)' },
  };

  return (
    <div className="space-y-5">
      <Card className="p-4 anim-fade">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Employee">
            <Select value={empCode} onChange={(e) => setEmpCode(e.target.value)} disabled={empLoading}>
              {empLoading && <option value="">Loading…</option>}
              {employees.map((e) => (
                <option key={e.emp_code} value={e.emp_code}>
                  {e.name} · {e.emp_code}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Month">
            <Select value={month} onChange={(e) => setMonth(e.target.value)}>
              {MONTHS_BACK.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end">
            {emp && (
              <div className="flex items-center gap-2.5 w-full surface-2 rounded-xl p-3">
                <div
                  className="grid place-items-center w-9 h-9 rounded-full text-xs font-bold text-white shrink-0"
                  style={{ background: 'var(--gradient-brand)' }}
                >
                  {emp.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm truncate">{emp.name}</p>
                  <p className="text-xs text-muted truncate">
                    {emp.department} · {emp.shift_start}–{emp.shift_end}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>

      {loading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 stagger">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-3 w-20 mb-2" />
              <Skeleton className="h-7 w-16" />
            </Card>
          ))}
        </div>
      )}

      {error && !loading && <Card className="p-6"><ErrorState message={error} onRetry={load} /></Card>}

      {!loading && !error && data && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 stagger">
            {statCards.map((s, i) => {
              const t = toneMap[s.tone];
              return (
                <Card key={i} className="p-4 anim-rise-sm">
                  <p className="text-xs font-semibold text-muted uppercase tracking-wider">{s.label}</p>
                  <p className="text-2xl font-extrabold mt-1.5 font-mono" style={{ color: t.fg }}>
                    {s.value}
                  </p>
                  {data.working_days === 0 && s.label === 'Attendance %' && (
                    <p className="text-[10px] text-faint mt-0.5">No working days in month</p>
                  )}
                </Card>
              );
            })}
          </div>

          <Card className="p-5 anim-rise-sm">
            <h3 className="text-h3 font-bold mb-1">Monthly breakdown</h3>
            <p className="text-xs text-muted mb-4">
              {emp?.name} · {MONTHS_BACK.find((m) => m.value === month)?.label}
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">Day distribution</p>
                <BarChart
                  data={[
                    { label: 'Present', value: data.present_days },
                    { label: 'Leave', value: data.leave_days },
                    { label: 'Half', value: data.half_days ?? 0 },
                    { label: 'Late', value: data.late_count },
                  ]}
                  color="var(--brand-500)"
                  height={200}
                  formatY={(v) => String(Math.round(v))}
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">Time summary (minutes)</p>
                <HorizontalBars
                  data={[
                    { label: 'Total late minutes', value: data.total_late_minutes },
                    { label: 'Total overtime', value: data.total_overtime_minutes },
                  ]}
                  color="var(--warn-500)"
                  formatValue={(v) => fmtMinutes(v)}
                />
              </div>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

// ============ Department Summary ============
function DepartmentSummarySection() {
  const { departments } = useDepartments();
  const [month, setMonth] = useState(currentMonthISO());
  const [deptFilter, setDeptFilter] = useState('');
  const [data, setData] = useState<DepartmentSummaryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .departmentSummary(month, deptFilter || undefined)
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Failed to load department summary');
        setLoading(false);
      });
  }, [month, deptFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const chartData = useMemo(
    () =>
      data
        ? data.departments
            .filter((d) => d.headcount > 0)
            .map((d) => ({ label: d.department, value: d.late_count, sub: `${d.headcount} people` }))
        : [],
    [data]
  );

  return (
    <div className="space-y-5">
      <Card className="p-4 anim-fade">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Month">
            <Select value={month} onChange={(e) => setMonth(e.target.value)}>
              {MONTHS_BACK.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Department (optional)">
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {loading && (
        <Card className="p-6">
          <Skeleton className="h-[260px] w-full" />
        </Card>
      )}

      {error && !loading && <Card className="p-6"><ErrorState message={error} onRetry={load} /></Card>}

      {!loading && !error && data && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-5 anim-rise-sm">
              <h3 className="text-h3 font-bold mb-1">Late arrivals by department</h3>
              <p className="text-xs text-muted mb-4">
                {MONTHS_BACK.find((m) => m.value === month)?.label}
              </p>
              {chartData.length > 0 ? (
                <HorizontalBars data={chartData} color="var(--warn-500)" formatValue={(v) => `${v} late`} />
              ) : (
                <EmptyState icon={<BarChart3 size={20} />} title="No data" description="No late arrivals this month." />
              )}
            </Card>

            <Card className="p-5 anim-rise-sm">
              <h3 className="text-h3 font-bold mb-1">Headcount vs present days</h3>
              <p className="text-xs text-muted mb-4">Department comparison</p>
              <BarChart
                data={data.departments.map((d) => ({
                  label: d.department.slice(0, 8),
                  value: d.present_days,
                  sub: `${d.headcount} headcount`,
                }))}
                color="var(--accent-500)"
                height={220}
                formatY={(v) => String(Math.round(v))}
              />
            </Card>
          </div>

          <Card className="overflow-hidden anim-fade">
            <div className="overflow-x-auto">
              <table className="w-full text-sm density-aware" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead>
                  <tr className="text-left text-xs text-muted border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                    <th className="font-semibold px-4 py-3">Department</th>
                    <th className="font-semibold px-4 py-3 text-right">Headcount</th>
                    <th className="font-semibold px-4 py-3 text-right">Present Days</th>
                    <th className="font-semibold px-4 py-3 text-right">Avg Work Hrs</th>
                    <th className="font-semibold px-4 py-3 text-right">Late Count</th>
                    <th className="font-semibold px-4 py-3 text-right">Total Late</th>
                    <th className="font-semibold px-4 py-3 text-right">Leave</th>
                    <th className="font-semibold px-4 py-3 text-right">On Duty</th>
                  </tr>
                </thead>
                <tbody>
                  {data.departments.map((d) => (
                    <tr key={d.department} className="border-b table-row-hover" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-4 py-3 font-semibold">{d.department}</td>
                      <td className="px-4 py-3 text-right font-mono">{d.headcount}</td>
                      <td className="px-4 py-3 text-right font-mono">{d.present_days}</td>
                      <td className="px-4 py-3 text-right font-mono">
                        {d.avg_work_hours === null ? (
                          <span className="text-faint">—</span>
                        ) : (
                          fmtHours(d.avg_work_hours)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono" style={{ color: d.late_count > 0 ? 'var(--warn-600)' : undefined }}>
                        {d.late_count}
                      </td>
                      <td className="px-4 py-3 text-right font-mono">{fmtMinutes(d.total_late_minutes)}</td>
                      <td className="px-4 py-3 text-right font-mono">{d.leave_count}</td>
                      <td className="px-4 py-3 text-right font-mono">{d.on_duty_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

// ============ Late Leaderboard ============
function LateLeaderboardSection() {
  const { departments } = useDepartments();
  const [month, setMonth] = useState(currentMonthISO());
  const [limit, setLimit] = useState(10);
  const [deptFilter, setDeptFilter] = useState('');
  const [data, setData] = useState<LateLeaderResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .lateLeaderboard(month, limit, deptFilter || undefined)
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Failed to load leaderboard');
        setLoading(false);
      });
  }, [month, limit, deptFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-5">
      <Card className="p-4 anim-fade">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Month">
            <Select value={month} onChange={(e) => setMonth(e.target.value)}>
              {MONTHS_BACK.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Limit (top N)" hint="Ties at the cutoff rank are kept.">
            <TextInput
              type="number"
              min={1}
              max={50}
              value={limit}
              onChange={(e) => setLimit(Math.max(1, Math.min(50, Number(e.target.value) || 10)))}
            />
          </Field>
          <Field label="Department (optional)">
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {loading && (
        <Card className="p-6 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </Card>
      )}

      {error && !loading && <Card className="p-6"><ErrorState message={error} onRetry={load} /></Card>}

      {!loading && !error && data && (
        <Card className="overflow-hidden anim-fade">
          <div className="p-5 border-b" style={{ borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-2">
              <Trophy size={18} style={{ color: 'var(--warn-500)' }} />
              <h3 className="text-h3 font-bold">Late-arrival leaderboard</h3>
            </div>
            <p className="text-xs text-muted mt-0.5">
              {MONTHS_BACK.find((m) => m.value === month)?.label} · competition ranking (ties preserved) · limit {limit}
            </p>
          </div>
          {data.leaderboard.length === 0 ? (
            <EmptyState icon={<Timer size={22} />} title="No late arrivals" description="Everyone was on time this month." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm density-aware" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead>
                  <tr className="text-left text-xs text-muted border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                    <th className="font-semibold px-4 py-3 w-16">Rank</th>
                    <th className="font-semibold px-4 py-3">Employee</th>
                    <th className="font-semibold px-4 py-3 hidden sm:table-cell">Department</th>
                    <th className="font-semibold px-4 py-3 text-right">Late Count</th>
                    <th className="font-semibold px-4 py-3 text-right">Total Late</th>
                  </tr>
                </thead>
                <tbody>
                  {data.leaderboard.map((p, i) => {
                    const prev = i > 0 ? data.leaderboard[i - 1] : null;
                    const isTie = prev !== null && prev.total_late_minutes === p.total_late_minutes;
                    return (
                      <tr key={p.emp_code} className="border-b table-row-hover" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="grid place-items-center w-8 h-8 rounded-lg text-xs font-bold shrink-0"
                              style={{
                                background: p.rank === 1 ? 'rgba(245,158,11,0.18)' : p.rank <= 3 ? 'var(--warn-100)' : 'var(--surface-3)',
                                color: p.rank === 1 ? 'var(--warn-600)' : p.rank <= 3 ? 'var(--warn-600)' : 'var(--text-muted)',
                              }}
                            >
                              {p.rank === 1 ? <Crown size={15} /> : p.rank}
                            </span>
                            {isTie && (
                              <span className="text-[10px] text-faint font-semibold">tie</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold">{p.name}</p>
                          <p className="text-xs text-muted font-mono">{p.emp_code}</p>
                        </td>
                        <td className="px-4 py-3 hidden sm:table-cell">
                          <Badge tone="neutral">{p.department}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">{p.late_count}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold" style={{ color: 'var(--warn-600)' }}>
                          {fmtMinutes(p.total_late_minutes)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

// ============ Department Trend ============
function DepartmentTrendSection() {
  const { departments } = useDepartments();
  const [dept, setDept] = useState('Engineering');
  const [from, setFrom] = useState(dateMinusDays(29));
  const [to, setTo] = useState(todayISO());
  const [data, setData] = useState<TrendResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rangeError = useMemo(() => {
    if (to < from) return 'End date must be on or after start date';
    const days = Math.round((new Date(to).getTime() - new Date(from).getTime()) / 86400000);
    if (days > 92) return 'Range cannot exceed 92 days';
    return null;
  }, [from, to]);

  const load = useCallback(() => {
    if (rangeError || !dept) return;
    setLoading(true);
    setError(null);
    api
      .departmentTrend(dept, from, to)
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Failed to load trend');
        setLoading(false);
      });
  }, [dept, from, to, rangeError]);

  useEffect(() => {
    load();
  }, [load]);

  const chartLabels = data ? data.trend.map((p) => p.date.slice(8)) : [];
  const rateSeries = data
    ? [{ name: 'Attendance rate', color: 'var(--brand-500)', points: data.trend.map((p) => p.attendance_rate), area: true }]
    : [];
  const avgSeries = data
    ? [{ name: '7-day moving avg', color: 'var(--accent-500)', points: data.trend.map((p) => p.moving_avg_7d), dashed: true }]
    : [];

  return (
    <div className="space-y-5">
      <Card className="p-4 anim-fade">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Field label="Department">
            <Select value={dept} onChange={(e) => setDept(e.target.value)}>
              {(departments.length > 0 ? departments : ['Engineering']).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="From date" error={rangeError ? rangeError : undefined}>
            <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} max={to} />
          </Field>
          <Field label="To date">
            <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} min={from} />
          </Field>
          <div className="flex items-end gap-2">
            <Button2 onClick={() => { setFrom(dateMinusDays(29)); setTo(todayISO()); }} />
          </div>
        </div>
      </Card>

      {loading && (
        <Card className="p-6">
          <Skeleton className="h-[300px] w-full" />
        </Card>
      )}

      {error && !loading && <Card className="p-6"><ErrorState message={error} onRetry={load} /></Card>}

      {!loading && !error && data && (
        <>
          <Card className="p-5 anim-rise-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-h3 font-bold">Attendance rate trend</h3>
                <p className="text-xs text-muted">
                  {dept} · {fmtDateShort(from)} – {fmtDateShort(to)} · weekends shown as gaps
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-3 h-0.5 rounded" style={{ background: 'var(--brand-500)' }} />
                  <span className="text-muted">Rate</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-3 h-0.5 rounded" style={{ background: 'var(--accent-500)' }} />
                  <span className="text-muted">7d avg</span>
                </span>
              </div>
            </div>
            <LineChart
              labels={chartLabels}
              series={[...rateSeries, ...avgSeries]}
              yUnit="%"
              yMax={100}
              formatY={(v) => v.toFixed(0)}
              height={300}
            />
          </Card>

          <Card className="overflow-hidden anim-fade">
            <div className="p-5 border-b" style={{ borderColor: 'var(--border)' }}>
              <h3 className="text-h3 font-bold">Daily detail</h3>
              <p className="text-xs text-muted mt-0.5">Null rates (weekends / no headcount) are not plotted on the chart</p>
            </div>
            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-sm density-aware" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead className="sticky top-0">
                  <tr className="text-left text-xs text-muted border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                    <th className="font-semibold px-4 py-3">Date</th>
                    <th className="font-semibold px-4 py-3 text-center">Day</th>
                    <th className="font-semibold px-4 py-3 text-right">Headcount</th>
                    <th className="font-semibold px-4 py-3 text-right">Present</th>
                    <th className="font-semibold px-4 py-3 text-right">Late</th>
                    <th className="font-semibold px-4 py-3 text-right">Rate</th>
                    <th className="font-semibold px-4 py-3 text-right">7d Avg</th>
                  </tr>
                </thead>
                <tbody>
                  {data.trend.map((p: TrendPoint) => {
                    const dow = new Date(p.date + 'T00:00:00').getDay();
                    const isWeekend = dow === 0 || dow === 6;
                    return (
                      <tr key={p.date} className="border-b table-row-hover" style={{ borderColor: 'var(--border)' }}>
                        <td className="px-4 py-2.5 text-muted text-xs">{fmtDateShort(p.date)}</td>
                        <td className="px-4 py-2.5 text-center">
                          {isWeekend ? (
                            <Badge tone="neutral" className="!py-0.5">WE</Badge>
                          ) : (
                            <span className="text-xs text-faint">WD</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">{p.headcount}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{p.present_count}</td>
                        <td className="px-4 py-2.5 text-right font-mono">{p.late_count}</td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {p.attendance_rate === null ? <span className="text-faint">—</span> : fmtPct(p.attendance_rate)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono">
                          {p.moving_avg_7d === null ? <span className="text-faint">—</span> : fmtPct(p.moving_avg_7d)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function Button2({ onClick }: { onClick: () => void }) {
  return (
    <button className="btn btn-soft w-full" onClick={onClick}>
      Last 30 days
    </button>
  );
}

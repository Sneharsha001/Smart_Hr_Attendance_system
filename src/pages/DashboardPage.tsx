import { useEffect, useMemo, useState } from 'react';
import {
  Users,
  Clock,
  UserCheck,
  Timer,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Activity,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAllEmployees } from '@/lib/hooks';
import { useRouter } from '@/lib/router';
import { fmtDate, fmtHours, fmtMinutes, fmtPct, todayISO, dateMinusDays, currentMonthISO } from '@/lib/format';
import type { AttendanceRecord, DepartmentSummaryRow, LateLeaderRow } from '@/lib/types';
import { Card, StatusBadge, Skeleton, EmptyState, Button } from '@/components/ui';
import { KpiCard } from '@/components/KpiCard';
import { LineChart, BarChart, DonutChart, HorizontalBars, Sparkline } from '@/components/charts';

export function DashboardPage() {
  const { navigate } = useRouter();
  const { employees, loading: empLoading } = useAllEmployees();
  const [todayRecords, setTodayRecords] = useState<AttendanceRecord[]>([]);
  const [recLoading, setRecLoading] = useState(true);
  const [deptSummary, setDeptSummary] = useState<DepartmentSummaryRow[]>([]);
  const [lateBoard, setLateBoard] = useState<LateLeaderRow[]>([]);
  const [trend, setTrend] = useState<{ date: string; rate: number | null }[]>([]);

  const today = todayISO();
  const month = currentMonthISO();

  useEffect(() => {
    let active = true;
    setRecLoading(true);
    api
      .listAttendance({ date_from: today, date_to: today, page: 1, page_size: 100 })
      .then((r) => active && (setTodayRecords(r.attendance), setRecLoading(false)))
      .catch(() => active && setRecLoading(false));
    api.departmentSummary(month).then((r) => active && setDeptSummary(r.departments)).catch(() => {});
    api.lateLeaderboard(month, 5).then((r) => active && setLateBoard(r.leaderboard)).catch(() => {});
    // trend for engineering last 14 days
    api
      .departmentTrend('Engineering', dateMinusDays(13), today)
      .then((r) => active && setTrend(r.trend.map((p) => ({ date: p.date, rate: p.attendance_rate }))))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [today, month]);

  const stats = useMemo(() => {
    const present = todayRecords.filter((r) => r.status === 'PRESENT' || r.status === 'WFH' || r.status === 'ON_DUTY').length;
    const late = todayRecords.filter((r) => (r.late_minutes ?? 0) > 0).length;
    const onLeave = todayRecords.filter((r) => r.status === 'LEAVE' || r.status === 'ABSENT').length;
    const avgHours = (() => {
      const hrs = todayRecords.filter((r) => r.work_hours != null).map((r) => r.work_hours as number);
      return hrs.length ? Math.round((hrs.reduce((s, h) => s + h, 0) / hrs.length) * 100) / 100 : null;
    })();
    return { present, late, onLeave, avgHours };
  }, [todayRecords]);

  const statusBreakdown = useMemo(() => {
    const counts: Record<string, number> = { PRESENT: 0, WFH: 0, ON_DUTY: 0, ABSENT: 0, LEAVE: 0 };
    todayRecords.forEach((r) => (counts[r.status] = (counts[r.status] || 0) + 1));
    return [
      { label: 'Present', value: counts.PRESENT, color: 'var(--accent-500)' },
      { label: 'WFH', value: counts.WFH, color: 'var(--info-500)' },
      { label: 'On Duty', value: counts.ON_DUTY, color: 'var(--brand-500)' },
      { label: 'Leave', value: counts.LEAVE, color: 'var(--warn-500)' },
      { label: 'Absent', value: counts.ABSENT, color: 'var(--danger-500)' },
    ].filter((d) => d.value > 0);
  }, [todayRecords]);

  const deptBars = useMemo(
    () =>
      deptSummary
        .slice(0, 6)
        .map((d) => ({ label: d.department, value: d.late_count, sub: `${d.headcount} people` })),
    [deptSummary]
  );

  const recent = useMemo(() => [...todayRecords].slice(0, 6), [todayRecords]);
  const totalEmps = employees.length;

  return (
    <div className="space-y-6">
      {/* Hero strip */}
      <div
        className="relative overflow-hidden rounded-2xl p-6 sm:p-8"
        style={{ background: 'var(--gradient-hero), var(--surface)', border: '1px solid var(--border)' }}
      >
        <div className="absolute inset-0 grid-bg pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted mb-2">
              <CalendarDays size={14} />
              <span>{fmtDate(today)}</span>
              <span className="opacity-50">·</span>
              <span>Reporting day</span>
            </div>
            <h2 className="text-h1 font-extrabold tracking-tight">Good morning, HR team</h2>
            <p className="text-muted mt-1.5 max-w-xl">
              {totalEmps > 0
                ? `Tracking attendance for ${totalEmps} employees across ${deptSummary.length || '—'} departments.`
                : 'Your organisation overview will appear here once data is available.'}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button variant="primary" icon={<Clock size={16} />} onClick={() => navigate('attendance')}>
              Open attendance
            </Button>
            <Button variant="soft" icon={<Users size={16} />} onClick={() => navigate('employees')}>
              Manage people
            </Button>
          </div>
        </div>
      </div>

      {/* KPI grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger">
        <KpiCard
          label="Total Employees"
          value={empLoading ? '—' : totalEmps}
          icon={<Users size={18} />}
          tone="brand"
          sub="across all departments"
          loading={empLoading}
        />
        <KpiCard
          label="Present Today"
          value={recLoading ? '—' : stats.present}
          icon={<UserCheck size={18} />}
          tone="accent"
          delta={{ value: `${totalEmps ? Math.round((stats.present / totalEmps) * 100) : 0}%`, direction: 'up', good: true }}
          sub="present + WFH + on-duty"
          loading={recLoading}
        />
        <KpiCard
          label="Late Arrivals"
          value={recLoading ? '—' : stats.late}
          icon={<Timer size={18} />}
          tone="warn"
          delta={{ value: `${stats.late} today`, direction: stats.late > 3 ? 'up' : 'flat', good: false }}
          sub="punched after shift start"
          loading={recLoading}
        />
        <KpiCard
          label="Avg Work Hours"
          value={recLoading ? '—' : stats.avgHours !== null ? fmtHours(stats.avgHours) : '—'}
          icon={<TrendingUp size={18} />}
          tone="info"
          sub="of completed shifts"
          loading={recLoading}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5 anim-rise-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-h3 font-bold">Attendance trend</h3>
              <p className="text-xs text-muted">Engineering · last 14 days · attendance rate %</p>
            </div>
            <Button variant="ghost" className="!py-1.5" onClick={() => navigate('analytics')}>
              Full analytics <ArrowRight size={14} />
            </Button>
          </div>
          {trend.length === 0 ? (
            <div className="h-[260px] grid place-items-center">
              <Skeleton className="w-full h-full" />
            </div>
          ) : (
            <LineChart
              labels={trend.map((t) => t.date.slice(8))}
              series={[
                {
                  name: 'Attendance rate',
                  color: 'var(--brand-500)',
                  points: trend.map((t) => t.rate),
                  area: true,
                },
              ]}
              yUnit="%"
              yMax={100}
              formatY={(v) => v.toFixed(0)}
            />
          )}
        </Card>

        <Card className="p-5 anim-rise-sm">
          <h3 className="text-h3 font-bold mb-1">Today's mix</h3>
          <p className="text-xs text-muted mb-4">Status distribution</p>
          {statusBreakdown.length === 0 ? (
            <EmptyState icon={<Activity size={22} />} title="No records yet" description="Punches will appear here." />
          ) : (
            <DonutChart
              data={statusBreakdown}
              centerLabel={String(stats.present + todayRecords.filter((r) => r.status === 'WFH' || r.status === 'ON_DUTY').length)}
              centerSub="checked in"
            />
          )}
        </Card>
      </div>

      {/* Late + department row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5 anim-rise-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-h3 font-bold">Late-arrival leaders</h3>
              <p className="text-xs text-muted">This month · top 5</p>
            </div>
            <Button variant="ghost" className="!py-1.5" onClick={() => navigate('analytics')}>
              View all <ArrowRight size={14} />
            </Button>
          </div>
          {lateBoard.length === 0 ? (
            <EmptyState icon={<AlertTriangle size={20} />} title="No late arrivals" description="Great — everyone's on time this month." />
          ) : (
            <ol className="space-y-2">
              {lateBoard.map((p) => (
                <li key={p.emp_code} className="flex items-center gap-3 p-2 rounded-lg table-row-hover">
                  <span
                    className="grid place-items-center w-7 h-7 rounded-lg text-xs font-bold shrink-0"
                    style={{
                      background: p.rank <= 3 ? 'var(--warn-100)' : 'var(--surface-3)',
                      color: p.rank <= 3 ? 'var(--warn-600)' : 'var(--text-muted)',
                    }}
                  >
                    {p.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{p.name}</p>
                    <p className="text-xs text-muted truncate">{p.department} · {p.emp_code}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-bold" style={{ color: 'var(--warn-600)' }}>{fmtMinutes(p.total_late_minutes)}</p>
                    <p className="text-[10px] text-faint">{p.late_count} late</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="lg:col-span-2 p-5 anim-rise-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-h3 font-bold">Late arrivals by department</h3>
              <p className="text-xs text-muted">This month · count of late punches</p>
            </div>
          </div>
          {deptBars.length === 0 ? (
            <Skeleton className="h-[200px]" />
          ) : (
            <HorizontalBars data={deptBars} color="var(--warn-500)" formatValue={(v) => `${v} late`} />
          )}
        </Card>
      </div>

      {/* Recent activity */}
      <Card className="p-5 anim-rise-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-h3 font-bold">Recent activity</h3>
            <p className="text-xs text-muted">Latest attendance records today</p>
          </div>
          <Button variant="ghost" className="!py-1.5" onClick={() => navigate('attendance')}>
            All records <ArrowRight size={14} />
          </Button>
        </div>
        {recLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <EmptyState icon={<Clock size={20} />} title="No activity yet" description="Today's punches will show up here." />
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm density-aware" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="font-semibold px-2 py-2">Employee</th>
                  <th className="font-semibold px-2 py-2">Status</th>
                  <th className="font-semibold px-2 py-2">Punch in</th>
                  <th className="font-semibold px-2 py-2">Punch out</th>
                  <th className="font-semibold px-2 py-2 text-right">Work</th>
                  <th className="font-semibold px-2 py-2 text-right">Late</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => {
                  const emp = employees.find((e) => e.emp_code === r.emp_code);
                  return (
                    <tr key={`${r.emp_code}-${r.date}`} className="border-t table-row-hover" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <div className="grid place-items-center w-8 h-8 rounded-full text-[11px] font-bold text-white shrink-0" style={{ background: 'var(--gradient-brand)' }}>
                            {(emp?.name || r.emp_code).slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{emp?.name ?? r.emp_code}</p>
                            <p className="text-xs text-muted font-mono">{r.emp_code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-2.5"><StatusBadge status={r.status} /></td>
                      <td className="px-2 py-2.5 font-mono text-xs">{r.punch_in ? new Date(r.punch_in).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—'}</td>
                      <td className="px-2 py-2.5 font-mono text-xs">{r.punch_out ? new Date(r.punch_out).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }) : '—'}</td>
                      <td className="px-2 py-2.5 text-right font-mono text-xs">{fmtHours(r.work_hours)}</td>
                      <td className="px-2 py-2.5 text-right font-mono text-xs" style={{ color: (r.late_minutes ?? 0) > 0 ? 'var(--warn-600)' : undefined }}>{fmtMinutes(r.late_minutes)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

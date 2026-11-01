import { useEffect, useMemo, useState, useCallback } from 'react';
import {
  LogIn,
  LogOut,
  Edit3,
  Filter,
  Clock,
  AlertCircle,
  Check,
  History,
  ArrowRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAllEmployees } from '@/lib/hooks';
import { useToasts } from '@/lib/toasts';
import { usePrefs } from '@/lib/prefs';
import {
  fmtDate,
  fmtHours,
  fmtMinutes,
  fmtTimeFromMs,
  fmtDateTime,
  todayISO,
  dateMinusDays,
} from '@/lib/format';
import type {
  AttendanceListResponse,
  AttendanceRecord,
  AttendanceStatus,
  AuditEntry,
  PunchStatus,
  RegularizePayload,
} from '@/lib/types';
import {
  Button,
  Card,
  Field,
  TextInput,
  Select,
  StatusBadge,
  Pagination,
  EmptyState,
  ErrorState,
  Skeleton,
  Modal,
  Drawer,
  Badge,
  Segmented,
} from '@/components/ui';

const PAGE_SIZES = [10, 20, 50, 100];
const STATUSES: AttendanceStatus[] = ['PRESENT', 'WFH', 'ON_DUTY', 'ABSENT', 'LEAVE'];
const PUNCH_STATUSES: PunchStatus[] = ['PRESENT', 'WFH', 'ON_DUTY'];

export function AttendancePage() {
  const { timeFormat } = usePrefs();
  const fmt24 = timeFormat === '24h';
  const { push } = useToasts();
  const { employees } = useAllEmployees();

  const [empCode, setEmpCode] = useState('');
  const [dateFrom, setDateFrom] = useState(dateMinusDays(13));
  const [dateTo, setDateTo] = useState(todayISO());
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [data, setData] = useState<AttendanceListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [punchOpen, setPunchOpen] = useState<'in' | 'out' | null>(null);
  const [regRecord, setRegRecord] = useState<AttendanceRecord | null>(null);

  const dateRangeError = useMemo(() => {
    if (dateFrom && dateTo && dateTo < dateFrom) return 'End date must be on or after start date';
    if (dateFrom && dateTo) {
      const days = Math.round((new Date(dateTo).getTime() - new Date(dateFrom).getTime()) / 86400000);
      if (days > 365) return 'Range too wide — narrow it down';
    }
    return null;
  }, [dateFrom, dateTo]);

  const load = useCallback(() => {
    if (dateRangeError) {
      setError(dateRangeError);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    api
      .listAttendance({
        emp_code: empCode || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
        status: (status as AttendanceStatus) || undefined,
        page,
        page_size: pageSize,
      })
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Failed to load attendance');
        setLoading(false);
      });
  }, [empCode, dateFrom, dateTo, status, page, pageSize, dateRangeError]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [empCode, dateFrom, dateTo, status, pageSize]);

  const resetFilters = () => {
    setEmpCode('');
    setDateFrom(dateMinusDays(13));
    setDateTo(todayISO());
    setStatus('');
  };

  return (
    <div className="space-y-5">
      {/* Punch action bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5 anim-rise-sm flex items-center gap-4">
          <div className="grid place-items-center w-12 h-12 rounded-xl shrink-0" style={{ background: 'rgba(16,185,129,0.12)', color: 'var(--accent-500)' }}>
            <LogIn size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold">Punch in</h3>
            <p className="text-xs text-muted">Record a shift start for an employee</p>
          </div>
          <Button variant="primary" icon={<LogIn size={16} />} onClick={() => setPunchOpen('in')}>
            Punch in
          </Button>
        </Card>
        <Card className="p-5 anim-rise-sm flex items-center gap-4">
          <div className="grid place-items-center w-12 h-12 rounded-xl shrink-0" style={{ background: 'rgba(14,165,233,0.12)', color: 'var(--info-500)' }}>
            <LogOut size={22} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold">Punch out</h3>
            <p className="text-xs text-muted">Close an open shift for an employee</p>
          </div>
          <Button variant="soft" icon={<LogOut size={16} />} onClick={() => setPunchOpen('out')}>
            Punch out
          </Button>
        </Card>
      </div>

      {/* Filters */}
      <Card className="p-4 anim-fade">
        <div className="flex items-center gap-2 mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
          <Filter size={14} /> Filters
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Field label="Employee code">
            <TextInput value={empCode} onChange={(e) => setEmpCode(e.target.value.toUpperCase())} placeholder="EMP1001" />
          </Field>
          <Field label="From date" error={dateRangeError && dateFrom && dateTo ? dateRangeError : undefined}>
            <TextInput type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </Field>
          <Field label="To date">
            <TextInput type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end gap-2">
            <Button variant="soft" className="flex-1" onClick={resetFilters}>Reset</Button>
          </div>
        </div>
      </Card>

      {/* Records */}
      <Card className="overflow-hidden anim-fade">
        <div className="overflow-x-auto">
          <table className="w-full text-sm density-aware" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr className="text-left text-xs text-muted border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <th className="font-semibold px-4 py-3">Code</th>
                <th className="font-semibold px-4 py-3 hidden md:table-cell">Name</th>
                <th className="font-semibold px-4 py-3">Date</th>
                <th className="font-semibold px-4 py-3">Status</th>
                <th className="font-semibold px-4 py-3">Punch in</th>
                <th className="font-semibold px-4 py-3">Punch out</th>
                <th className="font-semibold px-4 py-3 text-right hidden sm:table-cell">Work</th>
                <th className="font-semibold px-4 py-3 text-right hidden lg:table-cell">Late</th>
                <th className="font-semibold px-4 py-3 text-right hidden lg:table-cell">OT</th>
                <th className="font-semibold px-4 py-3 text-center">Half</th>
                <th className="font-semibold px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b" style={{ borderColor: 'var(--border)' }}>
                    {Array.from({ length: 11 }).map((_, j) => (
                      <td key={j} className="px-4 py-3"><Skeleton className="h-4 w-16" /></td>
                    ))}
                  </tr>
                ))}
              {!loading && error && (
                <tr><td colSpan={11}><ErrorState message={error} onRetry={load} /></td></tr>
              )}
              {!loading && !error && data && data.attendance.length === 0 && (
                <tr>
                  <td colSpan={11}>
                    <EmptyState icon={<Clock size={22} />} title="No attendance records" description="Adjust filters or punch in to create the first record." />
                  </td>
                </tr>
              )}
              {!loading &&
                !error &&
                data &&
                data.attendance.map((r) => {
                  const emp = employees.find((e) => e.emp_code === r.emp_code);
                  return (
                    <tr key={`${r.emp_code}-${r.date}`} className="border-b table-row-hover" style={{ borderColor: 'var(--border)' }}>
                      <td className="px-4 py-3 font-mono font-semibold text-xs">{r.emp_code}</td>
                      <td className="px-4 py-3 hidden md:table-cell font-medium truncate max-w-[160px]">{emp?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-muted text-xs">{fmtDate(r.date)}</td>
                      <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                      <td className="px-4 py-3 font-mono text-xs">{fmtTimeFromMs(r.punch_in, fmt24)}</td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {r.punch_out === null ? (
                          r.status === 'ABSENT' || r.status === 'LEAVE' ? (
                            <span className="text-faint">—</span>
                          ) : (
                            <Badge tone="warn" className="!py-0.5">open</Badge>
                          )
                        ) : (
                          fmtTimeFromMs(r.punch_out, fmt24)
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs hidden sm:table-cell">{fmtHours(r.work_hours)}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs hidden lg:table-cell" style={{ color: (r.late_minutes ?? 0) > 0 ? 'var(--warn-600)' : undefined }}>{fmtMinutes(r.late_minutes)}</td>
                      <td className="px-4 py-3 text-right font-mono text-xs hidden lg:table-cell" style={{ color: (r.overtime_minutes ?? 0) > 0 ? 'var(--accent-600)' : undefined }}>{fmtMinutes(r.overtime_minutes)}</td>
                      <td className="px-4 py-3 text-center">
                        {r.half_day ? <Badge tone="info" className="!py-0.5">½</Badge> : <span className="text-faint">—</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button variant="ghost" className="!py-1.5 !px-2.5" icon={<Edit3 size={14} />} onClick={() => setRegRecord(r)}>
                          <span className="hidden xl:inline">Regularize</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
        {!loading && !error && data && (
          <div className="px-4 pb-4 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <Pagination page={page} pageSize={pageSize} total={data.total} onPage={setPage} onPageSize={setPageSize} pageSizeOptions={PAGE_SIZES} />
          </div>
        )}
      </Card>

      {/* Punch modal */}
      {punchOpen && (
        <PunchModal
          kind={punchOpen}
          onClose={() => setPunchOpen(null)}
          onDone={(msg) => {
            push(msg);
            setPunchOpen(null);
            load();
          }}
        />
      )}

      {/* Regularize drawer */}
      {regRecord && (
        <RegularizeDrawer
          record={regRecord}
          employeeName={employees.find((e) => e.emp_code === regRecord.emp_code)?.name}
          onClose={() => setRegRecord(null)}
          onDone={(msg) => {
            push(msg);
            setRegRecord(null);
            load();
          }}
        />
      )}
    </div>
  );
}

// ---------------- Punch modal ----------------
function PunchModal({
  kind,
  onClose,
  onDone,
}: {
  kind: 'in' | 'out';
  onClose: () => void;
  onDone: (toast: { kind: 'success' | 'error'; title: string; message?: string }) => void;
}) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<PunchStatus>('PRESENT');
  const [timestamp, setTimestamp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const valid = /^EMP\d{4,6}$/.test(code);

  const submit = async () => {
    if (!valid) return;
    setSubmitting(true);
    setServerError(null);
    const punched_at = timestamp ? new Date(timestamp).getTime() : undefined;
    try {
      if (kind === 'in') {
        const r = await api.punchIn({ emp_code: code, status, punched_at });
        onDone({
          kind: 'success',
          title: 'Punched in',
          message: `${r.emp_code} · ${r.status} · late ${fmtMinutes(r.late_minutes)}`,
        });
      } else {
        const r = await api.punchOut({ emp_code: code, punched_at });
        onDone({
          kind: 'success',
          title: 'Punched out',
          message: `${r.emp_code} · ${fmtHours(r.work_hours)} worked${r.overtime_minutes > 0 ? ` · ${fmtMinutes(r.overtime_minutes)} OT` : ''}`,
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : (err as { error?: string })?.error || 'Punch failed';
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={kind === 'in' ? 'Punch in' : 'Punch out'}
      subtitle={kind === 'in' ? 'Record the start of a shift' : 'Close an open shift'}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={kind === 'in' ? 'primary' : 'soft'} icon={kind === 'in' ? <LogIn size={16} /> : <LogOut size={16} />} loading={submitting} disabled={!valid} onClick={submit}>
            {kind === 'in' ? 'Confirm punch in' : 'Confirm punch out'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Employee code" required error={!valid && code ? 'Must be EMP followed by 4–6 digits' : undefined}>
          <TextInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="EMP1001" autoFocus />
        </Field>

        {kind === 'in' && (
          <Field label="Status" required>
            <Segmented
              options={PUNCH_STATUSES.map((s) => ({ label: s.replace('_', ' '), value: s }))}
              value={status}
              onChange={(v) => setStatus(v as PunchStatus)}
            />
            <p className="mt-2 text-xs text-faint">Only PRESENT, WFH and ON_DUTY can punch in.</p>
          </Field>
        )}

        <Field label="Timestamp (optional)" hint="Leave empty to use the current time. IST is assumed.">
          <TextInput type="datetime-local" value={timestamp} onChange={(e) => setTimestamp(e.target.value)} />
        </Field>

        {serverError && (
          <div className="p-3 rounded-lg flex items-start gap-2 text-sm" style={{ background: 'var(--danger-50)', color: 'var(--danger-600)' }}>
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------------- Regularize drawer ----------------
function RegularizeDrawer({
  record,
  employeeName,
  onClose,
  onDone,
}: {
  record: AttendanceRecord;
  employeeName?: string;
  onClose: () => void;
  onDone: (toast: { kind: 'success' | 'error'; title: string; message?: string }) => void;
}) {
  const { timeFormat } = usePrefs();
  const fmt24 = timeFormat === '24h';
  const [status, setStatus] = useState<AttendanceStatus>(record.status);
  const [punchIn, setPunchIn] = useState(record.punch_in ? epochToLocalInput(record.punch_in) : '');
  const [punchOut, setPunchOut] = useState(record.punch_out ? epochToLocalInput(record.punch_out) : '');
  const [reason, setReason] = useState('');
  const [by, setBy] = useState('HR Operator');
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const noPunchStatus = status === 'ABSENT' || status === 'LEAVE';
  const before = record;

  const changes = useMemo(() => {
    const list: { field: string; from: unknown; to: unknown }[] = [];
    if (status !== before.status) list.push({ field: 'status', from: before.status, to: status });
    const newIn = noPunchStatus ? null : punchIn ? new Date(punchIn).getTime() : null;
    const newOut = noPunchStatus ? null : punchOut ? new Date(punchOut).getTime() : null;
    if (!noPunchStatus && newIn !== before.punch_in) list.push({ field: 'punch_in', from: before.punch_in, to: newIn });
    if (!noPunchStatus && newOut !== before.punch_out) list.push({ field: 'punch_out', from: before.punch_out, to: newOut });
    return list;
  }, [status, punchIn, punchOut, noPunchStatus, before]);

  const valid = reason.trim().length > 0 && by.trim().length > 0 && changes.length > 0;

  const submit = async () => {
    if (!valid) return;
    setSubmitting(true);
    setServerError(null);
    const payload: RegularizePayload = {
      status,
      reason: reason.trim(),
      regularized_by: by.trim(),
    };
    if (!noPunchStatus) {
      payload.punch_in = punchIn ? new Date(punchIn).getTime() : null;
      payload.punch_out = punchOut ? new Date(punchOut).getTime() : null;
    } else {
      payload.punch_in = null;
      payload.punch_out = null;
    }
    try {
      await api.regularize(record.emp_code, record.date, payload);
      onDone({ kind: 'success', title: 'Attendance regularized', message: `${record.emp_code} · ${record.date}` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : (err as { error?: string })?.error || 'Regularization failed';
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      title="Regularize attendance"
      width={520}
      footer={
        <div className="flex justify-end gap-2 w-full">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={<Check size={16} />} loading={submitting} disabled={!valid} onClick={submit}>
            {submitting ? 'Applying…' : 'Apply correction'}
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Record context */}
        <div className="surface-2 p-3.5 rounded-xl">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold">{employeeName ?? record.emp_code}</p>
              <p className="text-xs text-muted font-mono">{record.emp_code} · {fmtDate(record.date)}</p>
            </div>
            <StatusBadge status={record.status} />
          </div>
        </div>

        {/* Form */}
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value as AttendanceStatus)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Punch in" hint={noPunchStatus ? 'Cleared for ABSENT/LEAVE' : undefined}>
            <TextInput type="datetime-local" value={punchIn} onChange={(e) => setPunchIn(e.target.value)} disabled={noPunchStatus} />
          </Field>
          <Field label="Punch out">
            <TextInput type="datetime-local" value={punchOut} onChange={(e) => setPunchOut(e.target.value)} disabled={noPunchStatus} />
          </Field>
        </div>

        <Field label="Reason" required error={!reason.trim() ? 'Reason is mandatory' : undefined}>
          <TextInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Missed punch due to network issue" />
        </Field>

        <Field label="Regularized by" required error={!by.trim() ? 'Required' : undefined}>
          <TextInput value={by} onChange={(e) => setBy(e.target.value)} placeholder="HR Operator" />
        </Field>

        {/* Before / after diff */}
        {changes.length > 0 && (
          <div className="surface-2 p-4 rounded-xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3">Changes preview</p>
            <ul className="space-y-2">
              {changes.map((c, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <span className="font-mono text-xs font-semibold w-24 shrink-0">{c.field}</span>
                  <span className="font-mono text-xs text-muted line-through truncate">{formatVal(c.from, fmt24)}</span>
                  <ArrowRight size={14} className="text-faint shrink-0" />
                  <span className="font-mono text-xs font-semibold truncate" style={{ color: 'var(--accent-600)' }}>{formatVal(c.to, fmt24)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Audit history */}
        {record.history && record.history.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <History size={15} className="text-muted" />
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">Audit history</p>
            </div>
            <ol className="space-y-3">
              {record.history.map((h: AuditEntry, i) => (
                <li key={i} className="relative pl-6">
                  <span className="absolute left-0 top-1.5 w-2.5 h-2.5 rounded-full" style={{ background: 'var(--brand-500)' }} />
                  {i < record.history.length - 1 && (
                    <span className="absolute left-[5px] top-4 bottom-[-12px] w-px" style={{ background: 'var(--border)' }} />
                  )}
                  <div className="text-xs text-muted mb-1">
                    <span className="font-semibold text-text">{h.by}</span> · {fmtDateTime(h.at, fmt24)}
                  </div>
                  <p className="text-sm">{h.reason}</p>
                  {h.changes.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5">
                      {h.changes.map((ch, j) => (
                        <li key={j} className="text-xs font-mono text-muted">
                          {ch.field}: <span className="line-through">{formatVal(ch.from, fmt24)}</span> → <span className="text-text">{formatVal(ch.to, fmt24)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}

        {serverError && (
          <div className="p-3 rounded-lg flex items-start gap-2 text-sm" style={{ background: 'var(--danger-50)', color: 'var(--danger-600)' }}>
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}
      </div>
    </Drawer>
  );
}

function epochToLocalInput(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const da = String(d.getDate()).padStart(2, '0');
  const h = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${mo}-${da}T${h}:${mi}`;
}

function formatVal(v: unknown, fmt24: boolean): string {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'number') {
    if (v > 1e11) return fmtTimeFromMs(v, fmt24);
    return String(v);
  }
  return String(v);
}

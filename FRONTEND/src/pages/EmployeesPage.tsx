import { useEffect, useMemo, useState, useCallback } from 'react';
import { UserPlus, Users, Briefcase, AlertCircle, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { useDepartments } from '@/lib/hooks';
import { useToasts } from '@/lib/toasts';
import { fmtDate } from '@/lib/format';
import type { Employee, EmployeeListResponse } from '@/lib/types';
import {
  Button,
  Card,
  Field,
  TextInput,
  Select,
  SearchInput,
  Pagination,
  EmptyState,
  ErrorState,
  Skeleton,
  Modal,
  Badge,
} from '@/components/ui';

const PAGE_SIZES = [10, 20, 50, 100];

const EMPTY_FORM = {
  emp_code: '',
  name: '',
  email: '',
  department: '',
  shift_start: '09:00',
  shift_end: '18:00',
  joined_on: '',
};

type FormState = typeof EMPTY_FORM;

function validate(f: FormState): Record<string, string> {
  const e: Record<string, string> = {};
  if (!/^EMP\d{4,6}$/.test(f.emp_code)) e.emp_code = 'Must be EMP followed by 4–6 digits';
  if (f.name.trim().length < 1 || f.name.length > 100) e.name = 'Name must be 1–100 characters';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email) || f.email.length > 120) e.email = 'Enter a valid email (max 120 chars)';
  if (f.department.trim().length < 1 || f.department.length > 50) e.department = 'Department must be 1–50 characters';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.shift_start)) e.shift_start = 'Use 24-hour HH:MM';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.shift_end)) e.shift_end = 'Use 24-hour HH:MM';
  if (f.shift_start === f.shift_end) e.shift_end = 'Shift end must differ from start';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.joined_on)) e.joined_on = 'Use YYYY-MM-DD';
  return e;
}

export function EmployeesPage() {
  const { departments } = useDepartments();
  const { push } = useToasts();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [dept, setDept] = useState('');
  const [search, setSearch] = useState('');
  const [data, setData] = useState<EmployeeListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    api
      .listEmployees({ page, page_size: pageSize, department: dept || undefined, search: search || undefined })
      .then((r) => {
        setData(r);
        setLoading(false);
      })
      .catch((err) => {
        setError(err?.error || 'Failed to load employees');
        setLoading(false);
      });
  }, [page, pageSize, dept, search]);

  useEffect(() => {
    load();
  }, [load]);

  // debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      if (page !== 1) setPage(1);
      else load();
    }, 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [dept, pageSize]);

  const errors = useMemo(() => validate(form), [form]);
  const canSubmit = Object.keys(errors).length === 0 && !submitting;

  const update = (k: keyof FormState, v: string) => {
    setForm((p) => ({ ...p, [k]: v }));
    setTouched((p) => ({ ...p, [k]: true }));
    setServerError(null);
  };

  const submit = async () => {
    setTouched(Object.fromEntries(Object.keys(form).map((k) => [k, true])));
    if (Object.keys(errors).length > 0) return;
    setSubmitting(true);
    setServerError(null);
    try {
      const created = await api.createEmployee(form);
      push({ kind: 'success', title: 'Employee added', message: `${created.name} (${created.emp_code}) joined ${created.department}.` });
      setModalOpen(false);
      setForm(EMPTY_FORM);
      setTouched({});
      load();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : (err as { error?: string })?.error || 'Could not create employee';
      setServerError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const openModal = () => {
    setForm(EMPTY_FORM);
    setTouched({});
    setServerError(null);
    setModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="flex flex-1 flex-col sm:flex-row gap-3 max-w-2xl">
          <SearchInput value={search} onChange={setSearch} placeholder="Search name, code or email…" className="flex-1" />
          <Select value={dept} onChange={(e) => setDept(e.target.value)} className="sm:w-52">
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </Select>
        </div>
        <Button variant="primary" icon={<UserPlus size={16} />} onClick={openModal}>
          Add employee
        </Button>
      </div>

      <Card className="overflow-hidden anim-fade">
        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm density-aware" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
            <thead>
              <tr className="text-left text-xs text-muted border-b" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <th className="font-semibold px-4 py-3">Code</th>
                <th className="font-semibold px-4 py-3">Name</th>
                <th className="font-semibold px-4 py-3 hidden md:table-cell">Email</th>
                <th className="font-semibold px-4 py-3">Department</th>
                <th className="font-semibold px-4 py-3 hidden lg:table-cell">Shift</th>
                <th className="font-semibold px-4 py-3 hidden md:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                    <td className="px-4 py-3 hidden md:table-cell"><Skeleton className="h-4 w-44" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                    <td className="px-4 py-3 hidden lg:table-cell"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-4 py-3 hidden md:table-cell"><Skeleton className="h-4 w-24" /></td>
                  </tr>
                ))}

              {!loading && error && (
                <tr>
                  <td colSpan={6}>
                    <ErrorState message={error} onRetry={load} />
                  </td>
                </tr>
              )}

              {!loading && !error && data && data.employees.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={<Users size={22} />}
                      title={search || dept ? 'No employees match' : 'No employees yet'}
                      description={search || dept ? 'Try adjusting your search or filter.' : 'Add your first employee to get started.'}
                      action={!search && !dept && <Button variant="primary" icon={<UserPlus size={16} />} onClick={openModal}>Add employee</Button>}
                    />
                  </td>
                </tr>
              )}

              {!loading &&
                !error &&
                data &&
                data.employees.map((e: Employee) => (
                  <tr key={e.emp_code} className="border-b table-row-hover" style={{ borderColor: 'var(--border)' }}>
                    <td className="px-4 py-3 font-mono font-semibold text-xs">{e.emp_code}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="grid place-items-center w-8 h-8 rounded-full text-[11px] font-bold text-white shrink-0" style={{ background: 'var(--gradient-brand)' }}>
                          {e.name.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-semibold">{e.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted hidden md:table-cell font-mono text-xs">{e.email}</td>
                    <td className="px-4 py-3"><Badge tone="brand">{e.department}</Badge></td>
                    <td className="px-4 py-3 hidden lg:table-cell font-mono text-xs text-muted">{e.shift_start}–{e.shift_end}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted text-xs">{fmtDate(e.joined_on)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && !error && data && (
          <div className="px-4 pb-4 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
            <Pagination
              page={page}
              pageSize={pageSize}
              total={data.total}
              onPage={setPage}
              onPageSize={setPageSize}
              pageSizeOptions={PAGE_SIZES}
            />
          </div>
        )}
      </Card>

      {/* Add employee modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add employee"
        subtitle="Create a new employee record"
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" icon={<Check size={16} />} loading={submitting} disabled={!canSubmit} onClick={submit}>
              {submitting ? 'Creating…' : 'Create employee'}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Employee code" required error={touched.emp_code ? errors.emp_code : undefined} hint={!touched.emp_code ? 'EMP followed by 4–6 digits' : undefined}>
            <TextInput value={form.emp_code} onChange={(e) => update('emp_code', e.target.value.toUpperCase())} placeholder="EMP1001" maxLength={9} />
          </Field>
          <Field label="Full name" required error={touched.name ? errors.name : undefined}>
            <TextInput value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Aarav Sharma" maxLength={100} />
          </Field>
          <Field label="Email" required error={touched.email ? errors.email : undefined} className="sm:col-span-2">
            <TextInput type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="aarav.sharma@pulse.co" maxLength={120} />
          </Field>
          <Field label="Department" required error={touched.department ? errors.department : undefined}>
            <TextInput value={form.department} onChange={(e) => update('department', e.target.value)} placeholder="Engineering" maxLength={50} list="depts" />
            <datalist id="depts">
              {departments.map((d) => <option key={d} value={d} />)}
            </datalist>
          </Field>
          <Field label="Joining date" required error={touched.joined_on ? errors.joined_on : undefined} hint="YYYY-MM-DD">
            <TextInput type="date" value={form.joined_on} onChange={(e) => update('joined_on', e.target.value)} />
          </Field>
          <Field label="Shift start" required error={touched.shift_start ? errors.shift_start : undefined} hint="24-hour HH:MM">
            <TextInput type="time" value={form.shift_start} onChange={(e) => update('shift_start', e.target.value)} />
          </Field>
          <Field label="Shift end" required error={touched.shift_end ? errors.shift_end : undefined} hint="24-hour HH:MM">
            <TextInput type="time" value={form.shift_end} onChange={(e) => update('shift_end', e.target.value)} />
          </Field>
        </div>

        {serverError && (
          <div className="mt-4 p-3 rounded-lg flex items-start gap-2 text-sm" style={{ background: 'var(--danger-50)', color: 'var(--danger-600)' }}>
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="mt-4 p-3 rounded-lg text-xs text-muted flex items-center gap-2" style={{ background: 'var(--surface-3)' }}>
          <Briefcase size={14} className="shrink-0" />
          <code>created_at</code> is generated automatically by the server — no need to enter it.
        </div>
      </Modal>
    </div>
  );
}

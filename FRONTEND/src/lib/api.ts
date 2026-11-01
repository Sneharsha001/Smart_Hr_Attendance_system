import type {
  AttendanceRecord,
  AttendanceListResponse,
  AttendanceStatus,
  AuditEntry,
  DepartmentSummaryResponse,
  Employee,
  EmployeeListResponse,
  EmployeeMonthly,
  ExplainEndpoint,
  ExplainResponse,
  HealthResponse,
  LateLeaderResponse,
  PunchInResponse,
  PunchOutResponse,
  RegularizePayload,
  RegularizeResponse,
  TrendResponse,
} from './types';

// ============================================================
// Mock data layer
// The frontend is fully interactive with realistic illustrative
// data. When the FastAPI backend is connected, swap apiClient
// calls to use it — the component contract is identical.
// ============================================================

const DEPARTMENTS = ['Engineering', 'Design', 'Product', 'Marketing', 'Sales', 'People Ops', 'Finance'];
const NAMES = [
  'Aarav Sharma', 'Diya Patel', 'Vihaan Reddy', 'Ananya Iyer', 'Arjun Mehta',
  'Saanvi Gupta', 'Aditya Nair', 'Ishaan Verma', 'Kavya Rao', 'Reyansh Singh',
  'Anika Joshi', 'Vivaan Kapoor', 'Myra Khanna', 'Krishna Malhotra', 'Aadhya Bose',
  'Sai Prasad', 'Nitya Menon', 'Dhruv Acharya', 'Tara Chopra', 'Rohan Bhat',
  'Lena Mathew', 'Karan Das', 'Pia Nambiar', 'Yash Agarwal', 'Zara Sheikh',
  'Neha Pillai', 'Rahul Saxena', 'Meera Hegde', 'Ira Banerjee', 'Dev Trivedi',
];

function seededRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function randPick<T>(arr: T[], r: number): T {
  return arr[Math.floor(r * arr.length) % arr.length];
}

function epochFor(year: number, month: number, day: number, h: number, m: number): number {
  return new Date(`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+05:30`).getTime();
}

function isoFor(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isoMonth(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}

const SEED = 137;

function buildEmployees(): Employee[] {
  const rand = seededRand(SEED);
  const out: Employee[] = [];
  for (let i = 0; i < 36; i++) {
    const code = `EMP${String(1001 + i).padStart(4, '0')}`;
    const name = NAMES[i % NAMES.length];
    const dept = randPick(DEPARTMENTS, rand());
    const shifts = [
      { s: '09:00', e: '18:00' },
      { s: '09:30', e: '18:30' },
      { s: '10:00', e: '19:00' },
      { s: '08:30', e: '17:30' },
    ];
    const sh = shifts[Math.floor(rand() * shifts.length)];
    const joinMonthsAgo = Math.floor(rand() * 22) + 1;
    const now = new Date();
    const joined = new Date(now.getFullYear(), now.getMonth() - joinMonthsAgo, Math.floor(rand() * 27) + 1);
    out.push({
      emp_code: code,
      name,
      email: `${name.toLowerCase().replace(/[^a-z]/g, '.')}@pulse.co`,
      department: dept,
      shift_start: sh.s,
      shift_end: sh.e,
      joined_on: isoFor(joined.getFullYear(), joined.getMonth() + 1, joined.getDate()),
      created_at: joined.getTime() - Math.floor(rand() * 86400000),
    });
  }
  return out;
}

export const MOCK_EMPLOYEES = buildEmployees();

function buildAttendance(): AttendanceRecord[] {
  const rand = seededRand(SEED + 1);
  const out: AttendanceRecord[] = [];
  const today = new Date();
  for (let dayBack = 0; dayBack < 45; dayBack++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dayBack);
    const dow = d.getDay();
    const isWeekend = dow === 0 || dow === 6;
    for (const emp of MOCK_EMPLOYEES) {
      const r = rand();
      if (isWeekend && r < 0.94) continue;
      const statusRoll = rand();
      let status: AttendanceStatus = 'PRESENT';
      if (statusRoll < 0.04) status = 'ABSENT';
      else if (statusRoll < 0.1) status = 'LEAVE';
      else if (statusRoll < 0.18) status = 'WFH';
      else if (statusRoll < 0.23) status = 'ON_DUTY';

      const [sh] = emp.shift_start.split(':').map(Number);
      let lateMin = 0;
      let punchIn: number | null = null;
      let punchOut: number | null = null;
      let workHours: number | null = null;
      let overtime: number | null = null;
      let halfDay = false;

      if (status === 'ABSENT' || status === 'LEAVE') {
        // no punches
      } else {
        const lateness = Math.floor(rand() * 90);
        const baseH = sh;
        const inH = baseH + Math.floor(lateness / 60);
        const inM = (sh < 10 ? 0 : 0) + (lateness % 60);
        punchIn = epochFor(d.getFullYear(), d.getMonth() + 1, d.getDate(), baseH + Math.floor(lateness / 60), inM);
        if (lateness > 0 && status === 'PRESENT') lateMin = lateness;
        const shiftLen = 9 * 60;
        const ot = Math.floor(rand() * 80) - 20;
        const totalMins = shiftLen + ot + (lateness > 30 ? -30 : 0);
        punchOut = punchIn + totalMins * 60 * 1000;
        workHours = Math.round((totalMins / 60) * 100) / 100;
        overtime = ot > 0 ? ot : 0;
        halfDay = totalMins < 4.5 * 60;
      }

      out.push({
        emp_code: emp.emp_code,
        date: isoFor(d.getFullYear(), d.getMonth() + 1, d.getDate()),
        status,
        punch_in: punchIn,
        punch_out: punchOut,
        work_hours: workHours,
        late_minutes: status === 'PRESENT' || status === 'WFH' ? lateMin : null,
        overtime_minutes: status !== 'ABSENT' && status !== 'LEAVE' ? overtime : null,
        half_day: halfDay,
        history: [],
      });
    }
  }
  return out;
}

export const MOCK_ATTENDANCE = buildAttendance();

function mockEmployeeName(code: string): string {
  return MOCK_EMPLOYEES.find((e) => e.emp_code === code)?.name ?? 'Unknown';
}

function delay<T>(value: T, ms = 280): Promise<T> {
  return new Promise((res) => setTimeout(() => res(value), ms));
}

function err<T>(message: string, ms = 260): Promise<T> {
  return new Promise((_, rej) => setTimeout(() => rej({ error: message }), ms));
}

// ============================================================
// Response transformers (backend -> frontend types)
// ============================================================

interface BackendEmployeePage {
  items: Employee[];
  total: number;
  page: number;
  page_size: number;
}

interface BackendAttendancePage {
  items: AttendanceRecord[];
  total: number;
  page: number;
  page_size: number;
}

interface BackendDepartmentSummary {
  month: string;
  items: Array<{
    department: string;
    headcount: number;
    present_days: number;
    avg_work_hours: number | null;
    late_count: number;
    total_late_minutes: number;
    leave_count: number;
    on_duty_count: number;
  }>;
}

interface BackendLeaderboard {
  month: string;
  items: Array<{
    rank: number;
    emp_code: string;
    name: string;
    department: string;
    total_late_minutes: number;
    late_count: number;
  }>;
}

interface BackendTrend {
  department: string;
  items: Array<{
    date: string;
    is_working_day: boolean;
    headcount: number;
    present_count: number;
    late_count: number;
    attendance_rate: number | null;
    moving_avg_7d: number | null;
  }>;
}

interface BackendExplainResponse {
  endpoint: string;
  collection: string;
  explain: Record<string, unknown>;
}

interface BackendHealthResponse {
  status: 'ok';
}

function transformEmployeePage(backend: BackendEmployeePage): EmployeeListResponse {
  return {
    employees: backend.items,
    total: backend.total,
    page: backend.page,
    page_size: backend.page_size,
  };
}

function transformAttendancePage(backend: BackendAttendancePage): AttendanceListResponse {
  return {
    attendance: backend.items,
    total: backend.total,
    page: backend.page,
    page_size: backend.page_size,
  };
}

function transformDepartmentSummary(backend: BackendDepartmentSummary): DepartmentSummaryResponse {
  return {
    month: backend.month,
    departments: backend.items,
  };
}

function transformLateLeaderboard(backend: BackendLeaderboard): LateLeaderResponse {
  return {
    month: backend.month,
    limit: backend.items.length > 0 ? Math.max(...backend.items.map(i => i.rank)) : 10,
    leaderboard: backend.items,
  };
}

function transformTrend(backend: BackendTrend, from: string, to: string): TrendResponse {
  return {
    department: backend.department,
    from,
    to,
    trend: backend.items,
  };
}

function transformExplain(backend: BackendExplainResponse, query: Record<string, unknown>): ExplainResponse {
  return {
    endpoint: backend.endpoint,
    collection: backend.collection,
    query,
    explain: backend.explain,
  };
}

function transformHealth(backend: BackendHealthResponse): HealthResponse {
  return {
    status: backend.status === 'ok' ? 'ok' : 'down',
    service: 'pulshr-api',
    version: '2.0.0',
    timestamp: Date.now(),
  };
}

// ============================================================
// API client
// ============================================================

const API_BASE = (import.meta.env.VITE_API_BASE as string) || '';

function buildUrl(path: string, params: Record<string, unknown> = {}): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') sp.append(k, String(v));
  });
  const q = sp.toString();
  return `${API_BASE}${path}${q ? `?${q}` : ''}`;
}

async function http<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    throw body;
  }
  return res.json() as Promise<T>;
}

const USE_MOCK = !API_BASE;

export const api = {
  async health(): Promise<HealthResponse> {
    if (USE_MOCK) return delay({ status: 'ok', service: 'pulshr-api', version: '1.4.2', timestamp: Date.now() }, 240);
    const backend = await http<BackendHealthResponse>(buildUrl('/health'));
    return transformHealth(backend);
  },

  async listEmployees(params: {
    page?: number;
    page_size?: number;
    department?: string;
    search?: string;
  }): Promise<EmployeeListResponse> {
    if (USE_MOCK) {
      let list = [...MOCK_EMPLOYEES];
      if (params.department) list = list.filter((e) => e.department === params.department);
      if (params.search) {
        const q = params.search.toLowerCase();
        list = list.filter(
          (e) =>
            e.name.toLowerCase().includes(q) ||
            e.emp_code.toLowerCase().includes(q) ||
            e.email.toLowerCase().includes(q)
        );
      }
      list.sort((a, b) => a.emp_code.localeCompare(b.emp_code));
      const total = list.length;
      const page = params.page ?? 1;
      const pageSize = params.page_size ?? 20;
      const start = (page - 1) * pageSize;
      return delay({
        total,
        page,
        page_size: pageSize,
        employees: list.slice(start, start + pageSize),
      });
    }
    const backend = await http<BackendEmployeePage>(
      buildUrl('/employees', {
        page: params.page,
        page_size: params.page_size,
        department: params.department,
      })
    );
    return transformEmployeePage(backend);
  },

  async createEmployee(emp: Omit<Employee, 'created_at'>): Promise<Employee> {
    if (USE_MOCK) {
      if (MOCK_EMPLOYEES.some((e) => e.emp_code === emp.emp_code)) {
        return err<Employee>('Employee with this emp_code already exists');
      }
      const created: Employee = { ...emp, created_at: Date.now() };
      MOCK_EMPLOYEES.push(created);
      MOCK_EMPLOYEES.sort((a, b) => a.emp_code.localeCompare(b.emp_code));
      return delay(created, 480);
    }
    return http<Employee>(buildUrl('/employees'), {
      method: 'POST',
      body: JSON.stringify(emp),
    });
  },

  async listAttendance(params: {
    emp_code?: string;
    date_from?: string;
    date_to?: string;
    status?: AttendanceStatus;
    page?: number;
    page_size?: number;
  }): Promise<AttendanceListResponse> {
    if (USE_MOCK) {
      let list = [...MOCK_ATTENDANCE];
      if (params.emp_code) list = list.filter((a) => a.emp_code === params.emp_code);
      if (params.date_from) list = list.filter((a) => a.date >= params.date_from!);
      if (params.date_to) list = list.filter((a) => a.date <= params.date_to!);
      if (params.status) list = list.filter((a) => a.status === params.status);
      list.sort((a, b) =>
        a.date === b.date ? a.emp_code.localeCompare(b.emp_code) : b.date.localeCompare(a.date)
      );
      const total = list.length;
      const page = params.page ?? 1;
      const pageSize = params.page_size ?? 20;
      const start = (page - 1) * pageSize;
      return delay({
        total,
        page,
        page_size: pageSize,
        attendance: list.slice(start, start + pageSize),
      });
    }
    const backend = await http<BackendAttendancePage>(
      buildUrl('/attendance', {
        emp_code: params.emp_code,
        date_from: params.date_from,
        date_to: params.date_to,
        status: params.status,
        page: params.page,
        page_size: params.page_size,
      })
    );
    return transformAttendancePage(backend);
  },

  async punchIn(payload: {
    emp_code: string;
    status: 'PRESENT' | 'WFH' | 'ON_DUTY';
    punched_at?: number;
  }): Promise<PunchInResponse> {
    if (USE_MOCK) {
      const emp = MOCK_EMPLOYEES.find((e) => e.emp_code === payload.emp_code);
      if (!emp) return err<PunchInResponse>('Employee not found');
      const now = payload.punched_at ?? Date.now();
      const today = new Date();
      const isoToday = isoFor(today.getFullYear(), today.getMonth() + 1, today.getDate());
      const existing = MOCK_ATTENDANCE.find(
        (a) => a.emp_code === payload.emp_code && a.date === isoToday
      );
      if (existing && existing.punch_in) {
        return err<PunchInResponse>('Already punched in today');
      }
      const [sh] = emp.shift_start.split(':').map(Number);
      const shiftStart = epochFor(today.getFullYear(), today.getMonth() + 1, today.getDate(), sh, 0);
      const late = Math.max(0, Math.round((now - shiftStart) / 60000));
      if (existing) {
        existing.punch_in = now;
        existing.status = payload.status;
        existing.late_minutes = late;
      } else {
        MOCK_ATTENDANCE.unshift({
          emp_code: payload.emp_code,
          date: isoToday,
          status: payload.status,
          punch_in: now,
          punch_out: null,
          work_hours: null,
          late_minutes: late,
          overtime_minutes: null,
          half_day: false,
          history: [],
        });
      }
      return delay<PunchInResponse>({
        emp_code: payload.emp_code,
        date: isoToday,
        status: payload.status,
        punch_in: now,
        late_minutes: late,
      });
    }
    return http<PunchInResponse>(buildUrl('/attendance/punch-in'), {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async punchOut(payload: { emp_code: string; punched_at?: number }): Promise<PunchOutResponse> {
    if (USE_MOCK) {
      const emp = MOCK_EMPLOYEES.find((e) => e.emp_code === payload.emp_code);
      if (!emp) return err<PunchOutResponse>('Employee not found');
      const today = new Date();
      const isoToday = isoFor(today.getFullYear(), today.getMonth() + 1, today.getDate());
      const rec = MOCK_ATTENDANCE.find(
        (a) => a.emp_code === payload.emp_code && a.date === isoToday
      );
      if (!rec || !rec.punch_in) return err<PunchOutResponse>('No punch-in found for today');
      if (rec.punch_out) return err<PunchOutResponse>('Already punched out today');
      const now = payload.punched_at ?? Date.now();
      if (now <= rec.punch_in) return err<PunchOutResponse>('Punch-out must be after punch-in');
      const [sh, sm] = emp.shift_start.split(':').map(Number);
      const [eh, em] = emp.shift_end.split(':').map(Number);
      const shiftLen = eh * 60 + em - (sh * 60 + sm);
      const workMins = Math.round((now - rec.punch_in) / 60000);
      const ot = Math.max(0, workMins - shiftLen);
      rec.punch_out = now;
      rec.work_hours = Math.round((workMins / 60) * 100) / 100;
      rec.overtime_minutes = ot;
      rec.half_day = workMins < 4.5 * 60;
      return delay<PunchOutResponse>({
        emp_code: payload.emp_code,
        date: isoToday,
        punch_in: rec.punch_in,
        punch_out: now,
        work_hours: rec.work_hours,
        overtime_minutes: ot,
        half_day: rec.half_day,
      });
    }
    return http<PunchOutResponse>(buildUrl('/attendance/punch-out'), {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async regularize(
    emp_code: string,
    date: string,
    payload: RegularizePayload
  ): Promise<RegularizeResponse> {
    if (USE_MOCK) {
      const rec = MOCK_ATTENDANCE.find((a) => a.emp_code === emp_code && a.date === date);
      if (!rec) return err<RegularizeResponse>('Attendance record not found');
      const changes: { field: string; from: unknown; to: unknown }[] = [];
      const before = { ...rec };
      if (payload.status && payload.status !== rec.status) {
        changes.push({ field: 'status', from: rec.status, to: payload.status });
        rec.status = payload.status;
      }
      if (payload.punch_in !== undefined && payload.punch_in !== rec.punch_in) {
        changes.push({ field: 'punch_in', from: rec.punch_in, to: payload.punch_in });
        rec.punch_in = payload.punch_in;
      }
      if (payload.punch_out !== undefined && payload.punch_out !== rec.punch_out) {
        changes.push({ field: 'punch_out', from: rec.punch_out, to: payload.punch_out });
        rec.punch_out = payload.punch_out;
      }
      if (rec.status === 'ABSENT' || rec.status === 'LEAVE') {
        rec.punch_in = null;
        rec.punch_out = null;
        rec.work_hours = null;
        rec.late_minutes = null;
        rec.overtime_minutes = null;
        rec.half_day = false;
      } else if (rec.punch_in && rec.punch_out) {
        const workMins = Math.round((rec.punch_out - rec.punch_in) / 60000);
        rec.work_hours = Math.round((workMins / 60) * 100) / 100;
        if (workMins > 24 * 60) {
          return err<RegularizeResponse>('Punch duration cannot exceed 24 hours');
        }
      }
      const entry: AuditEntry = {
        at: Date.now(),
        by: payload.regularized_by,
        reason: payload.reason,
        changes,
      };
      rec.history = [...(rec.history || []), entry];
      if (changes.length === 0) {
        return err<RegularizeResponse>('No changes to apply');
      }
      void before;
      return delay<RegularizeResponse>({
        emp_code: rec.emp_code,
        date: rec.date,
        status: rec.status,
        punch_in: rec.punch_in,
        punch_out: rec.punch_out,
        work_hours: rec.work_hours,
        late_minutes: rec.late_minutes,
        overtime_minutes: rec.overtime_minutes,
        half_day: rec.half_day,
        history: rec.history,
      }, 480);
    }
    return http<RegularizeResponse>(buildUrl(`/attendance/${emp_code}/${date}`), {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async employeeMonthly(emp_code: string, month: string): Promise<EmployeeMonthly> {
    if (USE_MOCK) {
      const emp = MOCK_EMPLOYEES.find((e) => e.emp_code === emp_code);
      if (!emp) return err<EmployeeMonthly>('Employee not found');
      const [y, m] = month.split('-').map(Number);
      const daysInMonth = new Date(y, m, 0).getDate();
      const records = MOCK_ATTENDANCE.filter(
        (a) => a.emp_code === emp_code && a.date.startsWith(month)
      );
      let workingDays = 0;
      for (let d = 1; d <= daysInMonth; d++) {
        const dow = new Date(y, m - 1, d).getDay();
        if (dow !== 0 && dow !== 6) workingDays++;
      }
      const presentDays = records.filter((r) => r.status === 'PRESENT' || r.status === 'WFH' || r.status === 'ON_DUTY').length;
      const leaveDays = records.filter((r) => r.status === 'LEAVE').length;
      const lateRecords = records.filter((r) => (r.late_minutes ?? 0) > 0);
      const totalLate = lateRecords.reduce((s, r) => s + (r.late_minutes ?? 0), 0);
      const totalOt = records.reduce((s, r) => s + (r.overtime_minutes ?? 0), 0);
      const halfDays = records.filter((r) => r.half_day).length;
      const pct = workingDays > 0 ? Math.round((presentDays / workingDays) * 1000) / 10 : null;
      return delay<EmployeeMonthly>({
        emp_code,
        month,
        working_days: workingDays,
        present_days: presentDays,
        leave_days: leaveDays,
        late_count: lateRecords.length,
        total_late_minutes: totalLate,
        total_overtime_minutes: totalOt,
        attendance_pct: pct,
        half_days: halfDays,
      });
    }
    return http<EmployeeMonthly>(buildUrl(`/analytics/employees/${emp_code}/monthly`, { month }));
  },

  async departmentSummary(month: string, department?: string): Promise<DepartmentSummaryResponse> {
    if (USE_MOCK) {
      const [y, m] = month.split('-').map(Number);
      const monthEnd = isoFor(y, m, new Date(y, m, 0).getDate());
      const depts = department ? [department] : DEPARTMENTS;
      const rows = depts.map((dept) => {
        const emps = MOCK_EMPLOYEES.filter(
          (e) => e.department === dept && e.joined_on <= monthEnd
        );
        const records = MOCK_ATTENDANCE.filter(
          (a) => a.date.startsWith(month) && emps.some((e) => e.emp_code === a.emp_code)
        );
        const present = records.filter((r) => r.status === 'PRESENT' || r.status === 'WFH' || r.status === 'ON_DUTY').length;
        const hours = records.filter((r) => r.work_hours != null).map((r) => r.work_hours as number);
        const avgHours = hours.length > 0 ? Math.round((hours.reduce((s, h) => s + h, 0) / hours.length) * 100) / 100 : null;
        const late = records.filter((r) => (r.late_minutes ?? 0) > 0);
        const leave = records.filter((r) => r.status === 'LEAVE').length;
        const onDuty = records.filter((r) => r.status === 'ON_DUTY').length;
        return {
          department: dept,
          headcount: emps.length,
          present_days: present,
          avg_work_hours: avgHours,
          late_count: late.length,
          total_late_minutes: late.reduce((s, r) => s + (r.late_minutes ?? 0), 0),
          leave_count: leave,
          on_duty_count: onDuty,
        };
      });
      rows.sort((a, b) => a.department.localeCompare(b.department));
      return delay<DepartmentSummaryResponse>({ month, departments: rows });
    }
    const backend = await http<BackendDepartmentSummary>(
      buildUrl('/analytics/departments/summary', { month, department })
    );
    return transformDepartmentSummary(backend);
  },

  async lateLeaderboard(
    month: string,
    limit: number,
    department?: string
  ): Promise<LateLeaderResponse> {
    if (USE_MOCK) {
      const records = MOCK_ATTENDANCE.filter(
        (a) => a.date.startsWith(month) && (a.late_minutes ?? 0) > 0
      );
      const byEmp = new Map<string, { total: number; count: number }>();
      for (const r of records) {
        if (department) {
          const emp = MOCK_EMPLOYEES.find((e) => e.emp_code === r.emp_code);
          if (!emp || emp.department !== department) continue;
        }
        const cur = byEmp.get(r.emp_code) ?? { total: 0, count: 0 };
        cur.total += r.late_minutes ?? 0;
        cur.count += 1;
        byEmp.set(r.emp_code, cur);
      }
      const arr = Array.from(byEmp.entries()).map(([code, v]) => {
        const emp = MOCK_EMPLOYEES.find((e) => e.emp_code === code);
        return {
          emp_code: code,
          name: emp?.name ?? 'Unknown',
          department: emp?.department ?? '—',
          total_late_minutes: v.total,
          late_count: v.count,
        };
      });
      arr.sort((a, b) => b.total_late_minutes - a.total_late_minutes);
      // competition ranking (1, 2, 2, 4)
      const ranked: { emp_code: string; name: string; department: string; total_late_minutes: number; late_count: number; rank: number }[] = [];
      let rank = 1;
      for (let i = 0; i < arr.length; i++) {
        if (i > 0 && arr[i].total_late_minutes !== arr[i - 1].total_late_minutes) {
          rank = i + 1;
        }
        ranked.push({ ...arr[i], rank });
      }
      // apply limit to rank cutoff (keep all ties at the cutoff rank)
      const cutoff = ranked.findIndex((r) => r.rank > limit);
      const visible = cutoff === -1 ? ranked : ranked.slice(0, cutoff);
      return delay<LateLeaderResponse>({ month, limit, leaderboard: visible });
    }
    const backend = await http<BackendLeaderboard>(
      buildUrl('/analytics/leaderboard/late', { month, limit, department })
    );
    return transformLateLeaderboard(backend);
  },

  async departmentTrend(
    department: string,
    from: string,
    to: string
  ): Promise<TrendResponse> {
    if (USE_MOCK) {
      const fromD = new Date(from + 'T00:00:00+05:30');
      const toD = new Date(to + 'T00:00:00+05:30');
      if (toD < fromD) return err<TrendResponse>('Invalid date range');
      const diffDays = Math.round((toD.getTime() - fromD.getTime()) / 86400000);
      if (diffDays > 92) return err<TrendResponse>('Date range cannot exceed 92 days');
      const points: TrendResponse['trend'] = [];
      for (let i = 0; i <= diffDays; i++) {
        const d = new Date(fromD.getTime() + i * 86400000);
        const iso = isoFor(d.getFullYear(), d.getMonth() + 1, d.getDate());
        const dow = d.getDay();
        const isWorking = dow !== 0 && dow !== 6;
        const headcount = MOCK_EMPLOYEES.filter(
          (e) => e.department === department && e.joined_on <= iso
        ).length;
        const records = MOCK_ATTENDANCE.filter(
          (a) => a.date === iso && MOCK_EMPLOYEES.find((e) => e.emp_code === a.emp_code)?.department === department
        );
        const present = records.reduce((s, r) => {
          if (r.status === 'PRESENT' || r.status === 'WFH' || r.status === 'ON_DUTY') {
            return s + (r.half_day ? 0.5 : 1);
          }
          return s;
        }, 0);
        const late = records.filter((r) => (r.late_minutes ?? 0) > 0).length;
        let rate: number | null = null;
        if (!isWorking) rate = null;
        else if (headcount === 0) rate = null;
        else if (records.length === 0) rate = 0;
        else rate = Math.round((present / headcount) * 1000) / 10;
        points.push({
          date: iso,
          is_working_day: isWorking,
          headcount,
          present_count: present,
          late_count: late,
          attendance_rate: rate,
          moving_avg_7d: null,
        });
      }
      // 7-day moving average over non-null rates within the range
      for (let i = 0; i < points.length; i++) {
        const window = points.slice(Math.max(0, i - 6), i + 1);
        const validRates = window.filter((p) => p.attendance_rate !== null).map((p) => p.attendance_rate as number);
        if (validRates.length > 0) {
          points[i].moving_avg_7d = Math.round((validRates.reduce((s, r) => s + r, 0) / validRates.length) * 10) / 10;
        }
      }
      return delay<TrendResponse>({ department, from, to, trend: points });
    }
    const backend = await http<BackendTrend>(
      buildUrl(`/analytics/departments/${encodeURIComponent(department)}/trend`, { from, to })
    );
    return transformTrend(backend, from, to);
  },

  async explain(
    endpoint: ExplainEndpoint,
    params: Record<string, unknown>
  ): Promise<ExplainResponse> {
    if (USE_MOCK) {
      const collectionMap: Record<ExplainEndpoint, string> = {
        attendance_list: 'attendance',
        employee_monthly: 'attendance',
        department_summary: 'attendance',
        late_leaderboard: 'attendance',
        department_trend: 'attendance',
      };
      return delay<ExplainResponse>({
        endpoint,
        collection: collectionMap[endpoint],
        query: params,
        explain: {
          queryPlanner: {
            winningPlan: {
              stage: 'IXSCAN',
              keyPattern: { emp_code: 1, date: -1 },
              indexName: 'idx_emp_date',
              isMultiKey: false,
              direction: 'backward',
            },
            indexUsed: 'idx_emp_date',
            rejectedPlans: [],
          },
          executionStats: {
            executionSuccess: true,
            nReturned: 24,
            executionTimeMillis: 2,
            totalKeysExamined: 24,
            totalDocsExamined: 24,
          },
        },
      }, 420);
    }
    const backend = await http<BackendExplainResponse>(buildUrl(`/admin/explain/${endpoint}`, params));
    return transformExplain(backend, params);
  },
};
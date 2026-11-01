// ============================================================
// HR Smart Attendance System — API contract types
// Mirrors the FastAPI + MongoDB backend (openapi.yaml / DATA_MODEL.md)
// ============================================================

export type AttendanceStatus = 'PRESENT' | 'WFH' | 'ON_DUTY' | 'ABSENT' | 'LEAVE';
export type PunchStatus = 'PRESENT' | 'WFH' | 'ON_DUTY';

export interface Employee {
  emp_code: string;
  name: string;
  email: string;
  department: string;
  shift_start: string; // HH:MM
  shift_end: string; // HH:MM
  joined_on: string; // YYYY-MM-DD
  created_at: number; // epoch ms
}

export interface EmployeeListResponse {
  total: number;
  page: number;
  page_size: number;
  employees: Employee[];
}

export interface AuditChange {
  field: string;
  from: unknown;
  to: unknown;
}

export interface AuditEntry {
  at: number;
  by: string;
  reason: string;
  changes: AuditChange[];
}

export interface AttendanceRecord {
  emp_code: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  punch_in: number | null; // epoch ms
  punch_out: number | null; // epoch ms
  work_hours: number | null;
  late_minutes: number | null;
  overtime_minutes: number | null;
  half_day: boolean;
  history: AuditEntry[];
}

export interface AttendanceListResponse {
  total: number;
  page: number;
  page_size: number;
  attendance: AttendanceRecord[];
}

export interface PunchInResponse {
  emp_code: string;
  date: string;
  status: PunchStatus;
  punch_in: number;
  late_minutes: number;
}

export interface PunchOutResponse {
  emp_code: string;
  date: string;
  punch_in: number;
  punch_out: number;
  work_hours: number;
  overtime_minutes: number;
  half_day: boolean;
}

export interface RegularizePayload {
  status?: AttendanceStatus;
  punch_in?: number | null;
  punch_out?: number | null;
  reason: string;
  regularized_by: string;
}

export interface RegularizeResponse {
  emp_code: string;
  date: string;
  status: AttendanceStatus;
  punch_in: number | null;
  punch_out: number | null;
  work_hours: number | null;
  late_minutes: number | null;
  overtime_minutes: number | null;
  half_day: boolean;
  history: AuditEntry[];
}

export interface EmployeeMonthly {
  emp_code: string;
  month: string;
  working_days: number;
  present_days: number;
  leave_days: number;
  late_count: number;
  total_late_minutes: number;
  total_overtime_minutes: number;
  attendance_pct: number | null;
  half_days?: number;
}

export interface DepartmentSummaryRow {
  department: string;
  headcount: number;
  present_days: number;
  avg_work_hours: number | null;
  late_count: number;
  total_late_minutes: number;
  leave_count: number;
  on_duty_count: number;
}

export interface DepartmentSummaryResponse {
  month: string;
  departments: DepartmentSummaryRow[];
}

export interface LateLeaderRow {
  rank: number;
  emp_code: string;
  name: string;
  department: string;
  total_late_minutes: number;
  late_count: number;
}

export interface LateLeaderResponse {
  month: string;
  limit: number;
  leaderboard: LateLeaderRow[];
}

export interface TrendPoint {
  date: string;
  is_working_day: boolean;
  headcount: number;
  present_count: number;
  late_count: number;
  attendance_rate: number | null;
  moving_avg_7d: number | null;
}

export interface TrendResponse {
  department: string;
  from: string;
  to: string;
  trend: TrendPoint[];
}

export interface ExplainResponse {
  endpoint: string;
  collection: string;
  query: Record<string, unknown>;
  explain: {
    queryPlanner?: {
      indexUsed?: string;
      winningPlan?: Record<string, unknown>;
      rejectedPlans?: unknown[];
    };
    executionStats?: Record<string, unknown>;
    [key: string]: unknown;
  };
}

export type ExplainEndpoint =
  | 'attendance_list'
  | 'employee_monthly'
  | 'department_summary'
  | 'late_leaderboard'
  | 'department_trend';

export interface HealthResponse {
  status: 'ok' | 'degraded' | 'down';
  service?: string;
  version?: string;
  timestamp?: number;
}

export interface ApiError {
  error: string;
  detail?: string;
  field_errors?: Record<string, string>;
}

// Format helpers — IST-aware display, faithful to backend conventions
// All API instants are integer epoch milliseconds.

export function fmtDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00+05:30');
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export function fmtDateShort(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso + 'T00:00:00+05:30');
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}

export function fmtTimeFromMs(ms: number | null, fmt24 = true): string {
  if (ms === null || ms === undefined) return '—';
  return fmtTime(new Date(ms), fmt24);
}

export function fmtTime(d: Date, fmt24 = true): string {
  if (fmt24) {
    return d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
      hour12: false,
    });
  }
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
    hour12: true,
  });
}

export function fmtDateTime(ms: number | null, fmt24 = true): string {
  if (ms === null || ms === undefined) return '—';
  const d = new Date(ms);
  return `${fmtDateShort(toISODate(d))} · ${fmtTime(d, fmt24)}`;
}

export function fmtHours(h: number | null): string {
  if (h === null || h === undefined) return '—';
  if (h === 0) return '0h';
  const hours = Math.floor(h);
  const mins = Math.round((h - hours) * 60);
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function fmtMinutes(m: number | null): string {
  if (m === null || m === undefined) return '—';
  if (m === 0) return '0m';
  const h = Math.floor(m / 60);
  const min = Math.round(m % 60);
  if (h === 0) return `${min}m`;
  if (min === 0) return `${h}h`;
  return `${h}h ${min}m`;
}

export function fmtNumber(n: number | null | undefined, digits = 0): string {
  if (n === null || n === undefined) return '—';
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtPct(p: number | null, digits = 1): string {
  if (p === null || p === undefined) return '—';
  return `${p.toFixed(digits)}%`;
}

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentMonthISO(): string {
  return toISODate(new Date()).slice(0, 7);
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function dateMinusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return toISODate(d);
}

export function shiftDuration(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60;
  return mins;
}

export function isoToEpochMs(iso: string, time?: string): number {
  const t = time || '00:00';
  return new Date(`${iso}T${t}:00+05:30`).getTime();
}

export function epochToInputLocal(ms: number): string {
  // for datetime-local inputs (no timezone) — show IST
  const d = new Date(ms);
  const istDate = new Date(d.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  const y = istDate.getFullYear();
  const mo = String(istDate.getMonth() + 1).padStart(2, '0');
  const da = String(istDate.getDate()).padStart(2, '0');
  const h = String(istDate.getHours()).padStart(2, '0');
  const mi = String(istDate.getMinutes()).padStart(2, '0');
  return `${y}-${mo}-${da}T${h}:${mi}`;
}

export function classForStatus(status: string): string {
  switch (status) {
    case 'PRESENT':
      return 'present';
    case 'WFH':
      return 'wfh';
    case 'ON_DUTY':
      return 'onduty';
    case 'ABSENT':
      return 'absent';
    case 'LEAVE':
      return 'leave';
    default:
      return 'neutral';
  }
}

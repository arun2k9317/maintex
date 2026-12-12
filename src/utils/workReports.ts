import type { DailyWorkUpdate } from '@/services/dailyWork';
import { formatDateDDMMYYYY } from '@/utils/date';

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';
export type ReportView = 'summary' | 'client' | 'worker';

const pad2 = (n: number) => String(n).padStart(2, '0');

export function isoDateOnly(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function shiftReference(ref: Date, period: ReportPeriod, delta: -1 | 1): Date {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  if (period === 'daily') {
    d.setDate(d.getDate() + delta);
  } else if (period === 'weekly') {
    d.setDate(d.getDate() + 7 * delta);
  } else {
    d.setMonth(d.getMonth() + delta);
  }
  return d;
}

export function getPeriodBounds(
  ref: Date,
  period: ReportPeriod,
): { start: string; end: string } {
  const anchor = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());

  if (period === 'daily') {
    const iso = isoDateOnly(anchor);
    return { start: iso, end: iso };
  }

  if (period === 'weekly') {
    const day = anchor.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return { start: isoDateOnly(monday), end: isoDateOnly(sunday) };
  }

  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  return { start: isoDateOnly(start), end: isoDateOnly(end) };
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatPeriodLabel(
  ref: Date,
  period: ReportPeriod,
  bounds: { start: string; end: string },
): string {
  if (period === 'daily') {
    return formatDateDDMMYYYY(bounds.start);
  }
  if (period === 'weekly') {
    return `${formatDateDDMMYYYY(bounds.start)} – ${formatDateDDMMYYYY(bounds.end)}`;
  }
  return `${MONTH_NAMES[ref.getMonth()]} ${ref.getFullYear()}`;
}

export function filterUpdatesInPeriod(
  updates: DailyWorkUpdate[],
  start: string,
  end: string,
): DailyWorkUpdate[] {
  return updates.filter((u) => u.workDate >= start && u.workDate <= end);
}

export interface PeriodSummary {
  totalJobs: number;
  completed: number;
  ongoing: number;
  companyTotal: number;
  workerTotal: number;
}

export function summarizePeriod(updates: DailyWorkUpdate[]): PeriodSummary {
  let completed = 0;
  let ongoing = 0;
  let companyTotal = 0;
  let workerTotal = 0;
  for (const u of updates) {
    if (u.workStatus === 'completed') completed += 1;
    else ongoing += 1;
    companyTotal += u.amountForCompany;
    workerTotal += u.amountPaidToWorker;
  }
  return {
    totalJobs: updates.length,
    completed,
    ongoing,
    companyTotal,
    workerTotal,
  };
}

export interface ClientBreakdownRow {
  key: string;
  clientName: string;
  jobs: number;
  completed: number;
  ongoing: number;
  companyTotal: number;
  workerTotal: number;
}

export function breakdownByClient(updates: DailyWorkUpdate[]): ClientBreakdownRow[] {
  const map = new Map<string, ClientBreakdownRow>();

  for (const u of updates) {
    const key = u.clientId || u.clientName.trim() || 'unknown';
    const clientName = u.clientName.trim() || 'Unknown client';
    const row =
      map.get(key) ??
      ({
        key,
        clientName,
        jobs: 0,
        completed: 0,
        ongoing: 0,
        companyTotal: 0,
        workerTotal: 0,
      } satisfies ClientBreakdownRow);

    row.jobs += 1;
    if (u.workStatus === 'completed') row.completed += 1;
    else row.ongoing += 1;
    row.companyTotal += u.amountForCompany;
    row.workerTotal += u.amountPaidToWorker;
    map.set(key, row);
  }

  return [...map.values()].sort((a, b) => b.companyTotal - a.companyTotal || b.jobs - a.jobs);
}

export interface WorkerBreakdownRow {
  workerName: string;
  jobs: number;
  completed: number;
  ongoing: number;
  companyTotal: number;
  workerTotal: number;
}

function splitStaffNames(attended: string): string[] {
  return attended
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Job counts are per worker; amounts are split evenly when multiple staff attended. */
export function breakdownByWorker(updates: DailyWorkUpdate[]): WorkerBreakdownRow[] {
  const map = new Map<string, WorkerBreakdownRow>();

  for (const u of updates) {
    const names = splitStaffNames(u.attendedStaff);
    const staff = names.length > 0 ? names : ['Unassigned'];
    const share = staff.length;
    const workerShare = u.amountPaidToWorker / share;
    const companyShare = u.amountForCompany / share;

    for (const workerName of staff) {
      const row =
        map.get(workerName) ??
        ({
          workerName,
          jobs: 0,
          completed: 0,
          ongoing: 0,
          companyTotal: 0,
          workerTotal: 0,
        } satisfies WorkerBreakdownRow);

      row.jobs += 1;
      if (u.workStatus === 'completed') row.completed += 1;
      else row.ongoing += 1;
      row.workerTotal += workerShare;
      row.companyTotal += companyShare;
      map.set(workerName, row);
    }
  }

  return [...map.values()].sort((a, b) => b.jobs - a.jobs || b.workerTotal - a.workerTotal);
}
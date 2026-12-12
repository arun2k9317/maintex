/**
 * Shared DD-MM-YYYY date formatting and parsing helpers.
 */

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as DD-MM-YYYY */
export function todayDDMMYYYY(d: Date = new Date()): string {
  return `${pad2(d.getDate())}-${pad2(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/** Convert ISO YYYY-MM-DD (or timestamp / Date) to DD-MM-YYYY */
export function formatDateDDMMYYYY(value?: string | Date | null): string {
  if (!value) return '-';
  if (typeof value === 'string') {
    const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
    if (isoDateOnly) {
      const [, y, m, d] = isoDateOnly;
      return `${d}-${m}-${y}`;
    }
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
}

/** Convert timestamp / Date to DD-MM-YYYY, hh:mm am/pm */
export function formatDateTimeDDMMYYYY(value?: string | Date | null): string {
  if (!value) return '-';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  const datePart = `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
  const timePart = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

/**
 * Parse DD-MM-YYYY into ISO YYYY-MM-DD for Postgres DATE columns.
 * Returns null if invalid or non-existent calendar date (e.g. 31-02-2026).
 */
export function ddmmyyyyToIso(value: string): string | null {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value.trim());
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(year, month - 1, day);
  if (
    check.getFullYear() !== year ||
    check.getMonth() !== month - 1 ||
    check.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

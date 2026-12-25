/**
 * Calendar helpers that work on plain YYYY-MM-DD keys. Arithmetic is done in UTC
 * so daylight-saving changes can never skip or repeat a day.
 */

const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, '0');

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toTimeKey(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toUtc(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(key: string, days: number): string {
  return fromUtc(toUtc(key) + days * DAY_MS);
}

/** Inclusive number of days from `from` to `to`. */
export function daysInclusive(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS) + 1;
}

/** 0 = Monday … 6 = Sunday (ISO weeks, as used in Sweden). */
export function weekdayIndex(key: string): number {
  return (new Date(toUtc(key)).getUTCDay() + 6) % 7;
}

export function startOfWeek(key: string): string {
  return addDays(key, -weekdayIndex(key));
}

export const monthOf = (key: string) => key.slice(0, 7);
export const yearOf = (key: string) => key.slice(0, 4);
export const startOfMonth = (key: string) => `${monthOf(key)}-01`;

/** Moves a YYYY-MM month key. */
export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export const endOfMonth = (month: string) => `${month}-${pad(daysInMonth(month))}`;

export function monthLabel(month: string, withYear = true): string {
  const [y, m] = month.split('-').map(Number);
  return withYear ? `${MONTHS[m - 1]} ${y}` : MONTHS[m - 1];
}

/** "7–13 Dec 2026", "28 Dec 2026 – 3 Jan 2027", or "Jul–Dec 2026" when only the months matter. */
export function rangeLabel(from: string, to: string, monthsOnly = false): string {
  const [a, b] = [from, to].map((key) => {
    const [y, m, d] = key.split('-').map(Number);
    return { y, m: MONTHS[m - 1].slice(0, 3), d };
  });
  const start = monthsOnly ? a.m : `${a.d} ${a.m}`;
  const end = monthsOnly ? `${b.m} ${b.y}` : `${b.d} ${b.m} ${b.y}`;
  if (a.y !== b.y) return `${start} ${a.y} – ${end}`;
  if (from === to) return end;
  if (monthsOnly) return `${start}–${end}`;
  return a.m === b.m ? `${a.d}–${end}` : `${start} – ${end}`;
}

/** The same day in another year. 29 February becomes the 28th where there is none. */
export function sameDayInYear(key: string, year: string): string {
  const month = `${year}-${key.slice(5, 7)}`;
  return `${month}-${pad(Math.min(Number(key.slice(8)), daysInMonth(month)))}`;
}

/** "25 December". */
export function longDay(key: string): string {
  const [, m, d] = key.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export function dayLabel(key: string, today: string): string {
  if (key === today) return 'Today';
  if (key === addDays(today, -1)) return 'Yesterday';
  const [y, m, d] = key.split('-').map(Number);
  const base = `${WEEKDAYS[weekdayIndex(key)].slice(0, 3)} ${d} ${MONTHS[m - 1].slice(0, 3)}`;
  return yearOf(key) === yearOf(today) ? base : `${base} ${y}`;
}

/** Accepts 9:05, 09.05 or 0905 and returns HH:mm, or null when it is not a time. */
export function parseTime(input: string): string | null {
  const match = /^\s*(\d{1,2})[:.]?(\d{2})\s*$/.exec(input);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  return h < 24 && m < 60 ? `${pad(h)}:${pad(m)}` : null;
}

/** The instant a local day and time refer to in the device's current time zone. */
export function toInstant(dateKey: string, timeKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [h, min] = timeKey.split(':').map(Number);
  return new Date(y, m - 1, d, h, min).toISOString();
}

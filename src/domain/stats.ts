import {
  addDays, addMonths, daysInclusive, daysInMonth, monthLabel, monthOf, startOfMonth, startOfWeek,
  startOfYear, WEEKDAYS, weekdayIndex, yearOf,
} from './dates';
import type { DrinkEntry, ProductSnapshot } from './types';

export type RangeKey = 'week' | 'month' | 'sixMonths' | 'year' | 'all';
export type Metric = 'drinks' | 'caffeine' | 'spend';

export interface DateRange {
  from: string;
  to: string;
}

export interface Totals {
  drinks: number;
  caffeineMg: number;
  volumeMl: number;
  spend: number;
  /** Entries left out of the caffeine or spend sums because the value is unknown. */
  unknownCaffeine: number;
  unknownPrice: number;
}

export interface Bucket {
  key: string;
  /** Short axis label. Empty when the axis would be too crowded. */
  label: string;
  /** Full label for the read-out and for screen readers. */
  title: string;
  value: number;
}

export interface Ranked {
  key: string;
  label: string;
  count: number;
  share: number;
  spend: number;
  sample: ProductSnapshot;
}

/** Money is summed in öre so that repeated addition cannot drift. */
const toMinor = (n: number) => Math.round(n * 100);

export function totals(entries: readonly DrinkEntry[]): Totals {
  let caffeineMg = 0, volumeMl = 0, minor = 0, unknownCaffeine = 0, unknownPrice = 0;
  for (const e of entries) {
    volumeMl += e.volumeMl;
    if (e.caffeineMg === null) unknownCaffeine++;
    else caffeineMg += e.caffeineMg;
    if (e.price === null) unknownPrice++;
    else minor += toMinor(e.price);
  }
  return { drinks: entries.length, caffeineMg, volumeMl, spend: minor / 100, unknownCaffeine, unknownPrice };
}

export function inRange(entries: readonly DrinkEntry[], range: DateRange): DrinkEntry[] {
  return entries.filter((e) => e.localDate >= range.from && e.localDate <= range.to);
}

/** The selected period up to and including today. */
export function resolveRange(key: RangeKey, today: string, entries: readonly DrinkEntry[]): DateRange {
  switch (key) {
    case 'week':
      return { from: startOfWeek(today), to: today };
    case 'month':
      return { from: startOfMonth(today), to: today };
    case 'sixMonths':
      return { from: `${addMonths(monthOf(today), -5)}-01`, to: today };
    case 'year':
      return { from: startOfYear(today), to: today };
    case 'all':
      return { from: firstDate(entries) ?? today, to: today };
  }
}

export function firstDate(entries: readonly DrinkEntry[]): string | null {
  return entries.reduce<string | null>((min, e) => (min === null || e.localDate < min ? e.localDate : min), null);
}

/**
 * Days to average over: the period, but never counting days before the first
 * entry ever logged. Someone who started on Friday is not averaged over a year.
 */
export function activeDays(range: DateRange, firstEver: string | null): number {
  if (firstEver === null || firstEver > range.to) return 0;
  return daysInclusive(firstEver > range.from ? firstEver : range.from, range.to);
}

export interface Averages {
  perDay: number;
  perWeek: number;
  perMonth: number;
  spendPerWeek: number;
  spendPerMonth: number;
  /** null when no entry has a price. */
  pricePerDrink: number | null;
}

const DAYS_PER_MONTH = 365.25 / 12;

export function averages(t: Totals, days: number): Averages {
  const perDay = days > 0 ? t.drinks / days : 0;
  const spendPerDay = days > 0 ? t.spend / days : 0;
  const priced = t.drinks - t.unknownPrice;
  return {
    perDay,
    perWeek: perDay * 7,
    perMonth: perDay * DAYS_PER_MONTH,
    spendPerWeek: spendPerDay * 7,
    spendPerMonth: spendPerDay * DAYS_PER_MONTH,
    pricePerDrink: priced > 0 ? t.spend / priced : null,
  };
}

function metricOf(entry: DrinkEntry, metric: Metric): number {
  if (metric === 'drinks') return 1;
  return metric === 'caffeine' ? (entry.caffeineMg ?? 0) : toMinor(entry.price ?? 0) / 100;
}

function sumBy(entries: readonly DrinkEntry[], metric: Metric, keyOf: (e: DrinkEntry) => string) {
  const map = new Map<string, number>();
  for (const e of entries) map.set(keyOf(e), (map.get(keyOf(e)) ?? 0) + metricOf(e, metric));
  return map;
}

/** Chart buckets for a period: days for a week or month, months beyond that, years for long histories. */
export function buckets(key: RangeKey, metric: Metric, entries: readonly DrinkEntry[], today: string): Bucket[] {
  const range = resolveRange(key, today, entries);
  const selected = inRange(entries, range);

  if (key === 'week' || key === 'month') {
    const count = key === 'week' ? 7 : daysInMonth(monthOf(today));
    const sums = sumBy(selected, metric, (e) => e.localDate);
    return Array.from({ length: count }, (_, i) => {
      const day = addDays(range.from, i);
      const n = Number(day.slice(8));
      const weekday = WEEKDAYS[weekdayIndex(day)];
      return {
        key: day,
        label: key === 'week' ? weekday.slice(0, 3) : n === 1 || n % 5 === 0 ? String(n) : '',
        title: `${weekday} ${n} ${monthLabel(monthOf(day), false)}`,
        value: sums.get(day) ?? 0,
      };
    });
  }

  const firstMonth = key === 'year' ? `${yearOf(today)}-01` : monthOf(range.from);
  const lastMonth = key === 'year' ? `${yearOf(today)}-12` : monthOf(today);
  const months: string[] = [];
  for (let m = firstMonth; m <= lastMonth; m = addMonths(m, 1)) months.push(m);

  if (key === 'all' && months.length > 12) {
    const sums = sumBy(selected, metric, (e) => yearOf(e.localDate));
    const first = Number(yearOf(range.from));
    return Array.from({ length: Number(yearOf(today)) - first + 1 }, (_, i) => {
      const year = String(first + i);
      return { key: year, label: year, title: year, value: sums.get(year) ?? 0 };
    });
  }

  const sums = sumBy(selected, metric, (e) => monthOf(e.localDate));
  return months.map((m) => ({
    key: m,
    label: months.length > 7 ? monthLabel(m, false).slice(0, 1) : monthLabel(m, false).slice(0, 3),
    title: monthLabel(m),
    value: sums.get(m) ?? 0,
  }));
}

function rank(entries: readonly DrinkEntry[], keyOf: (e: DrinkEntry) => string, labelOf: (e: DrinkEntry) => string) {
  const map = new Map<string, { entry: DrinkEntry; count: number; minor: number }>();
  for (const e of entries) {
    const item = map.get(keyOf(e)) ?? { entry: e, count: 0, minor: 0 };
    item.count++;
    item.minor += toMinor(e.price ?? 0);
    if (e.consumedAt > item.entry.consumedAt) item.entry = e;
    map.set(keyOf(e), item);
  }
  return [...map]
    .map(([key, { entry, count, minor }]): Ranked => ({
      key, count, label: labelOf(entry), share: count / entries.length, spend: minor / 100, sample: entry.product,
    }))
    // Ties go to the name, so the order never flickers between renders.
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export const productKey = (e: DrinkEntry) => e.productId ?? `${e.product.brand}|${e.product.name}`;

export const rankBrands = (entries: readonly DrinkEntry[]) =>
  rank(entries, (e) => e.product.brand, (e) => e.product.brand);

export const rankProducts = (entries: readonly DrinkEntry[]) => rank(entries, productKey, (e) => e.product.name);

export function byWeekday(entries: readonly DrinkEntry[]): Bucket[] {
  const counts = Array<number>(7).fill(0);
  for (const e of entries) counts[weekdayIndex(e.localDate)]++;
  return counts.map((value, i) => ({ key: String(i), label: WEEKDAYS[i].slice(0, 3), title: WEEKDAYS[i], value }));
}

export function peak(items: readonly Bucket[]): Bucket | null {
  const best = items.reduce<Bucket | null>((top, b) => (top === null || b.value > top.value ? b : top), null);
  return best && best.value > 0 ? best : null;
}

export function mostActiveMonth(entries: readonly DrinkEntry[]): Bucket | null {
  const sums = sumBy(entries, 'drinks', (e) => monthOf(e.localDate));
  return peak([...sums].sort().map(([key, value]) => ({ key, label: key, title: monthLabel(key), value })));
}

export function priciest(entries: readonly DrinkEntry[]): DrinkEntry | null {
  return entries.reduce<DrinkEntry | null>(
    (top, e) => (e.price !== null && (top === null || e.price > (top.price ?? 0)) ? e : top),
    null,
  );
}

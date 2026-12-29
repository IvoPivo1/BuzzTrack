import {
  addDays, addMonths, daysInclusive, endOfMonth, monthLabel, MONTHS, monthOf, rangeLabel, sameDayInYear, startOfMonth,
  startOfWeek, WEEKDAYS, weekdayIndex, yearOf,
} from './dates';
import type { Currency, DrinkEntry, ProductSnapshot } from './types';

export type RangeKey = 'week' | 'month' | 'sixMonths' | 'year' | 'all';
export type Metric = 'drinks' | 'caffeine' | 'spend';
/** What one bar stands for. */
export type Group = 'day' | 'week' | 'month' | 'year';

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
  spend: number;
  /** In the metric the list is ranked by. */
  value: number;
  /** Part of the whole list's value, 0 to 1. */
  share: number;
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

/**
 * Entries for adding up money. Amounts in another currency can't be added without a rate, so those
 * count as unknown and the screens say how many were left out.
 */
export function inCurrency(entries: readonly DrinkEntry[], currency: Currency): readonly DrinkEntry[] {
  const foreign = (e: DrinkEntry) => e.price !== null && e.currency !== currency;
  return entries.some(foreign) ? entries.map((e) => (foreign(e) ? { ...e, price: null } : e)) : entries;
}

export function inRange(entries: readonly DrinkEntry[], range: DateRange): DrinkEntry[] {
  return entries.filter((e) => e.localDate >= range.from && e.localDate <= range.to);
}

/** The whole period, also the days still to come. `back` counts periods into the past. */
export function fullRange(key: RangeKey, today: string, entries: readonly DrinkEntry[], back = 0): DateRange {
  switch (key) {
    case 'week': {
      const from = addDays(startOfWeek(today), -7 * back);
      return { from, to: addDays(from, 6) };
    }
    case 'month': {
      const month = addMonths(monthOf(today), -back);
      return { from: startOfMonth(month), to: endOfMonth(month) };
    }
    case 'sixMonths': {
      const last = addMonths(monthOf(today), -6 * back);
      return { from: startOfMonth(addMonths(last, -5)), to: endOfMonth(last) };
    }
    case 'year': {
      const year = Number(yearOf(today)) - back;
      return { from: `${year}-01-01`, to: `${year}-12-31` };
    }
    case 'all':
      return { from: firstDate(entries) ?? today, to: today };
  }
}

const upTo = (range: DateRange, day: string): DateRange => (range.to > day ? { ...range, to: day } : range);

/** The selected period up to and including today. */
export const resolveRange = (key: RangeKey, today: string, entries: readonly DrinkEntry[], back = 0): DateRange =>
  upTo(fullRange(key, today, entries, back), today);

/**
 * What a period is compared with: the one before it. While a period is still running, only the
 * same number of its days count, so Tuesday is not held against a whole week. null when the log
 * doesn't reach back that far, because half a period would say nothing.
 */
export function previousRange(key: RangeKey, today: string, entries: readonly DrinkEntry[], back = 0): DateRange | null {
  const first = firstDate(entries);
  if (key === 'all' || first === null) return null;
  const before = fullRange(key, today, entries, back + 1);
  if (first > before.from) return null;
  if (fullRange(key, today, entries, back).to <= today) return before;
  if (key === 'year') return { from: before.from, to: sameDayInYear(today, yearOf(before.from)) };
  const elapsed = daysInclusive(fullRange(key, today, entries, back).from, today);
  return upTo(before, addDays(before.from, elapsed - 1));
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

export const totalOf = (t: Totals, metric: Metric) => ({ drinks: t.drinks, caffeine: t.caffeineMg, spend: t.spend })[metric];

function sumBy(entries: readonly DrinkEntry[], metric: Metric, keyOf: (e: DrinkEntry) => string) {
  const map = new Map<string, number>();
  for (const e of entries) {
    const key = keyOf(e);
    map.set(key, (map.get(key) ?? 0) + metricOf(e, metric));
  }
  return map;
}

const monthsBetween = ({ from, to }: DateRange) =>
  (Number(yearOf(to)) - Number(yearOf(from))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + 1;

/** Ways to split a period into bars that are still wide enough to read. The first is the default. */
export function groupsFor(key: RangeKey, today: string, entries: readonly DrinkEntry[]): readonly Group[] {
  switch (key) {
    case 'week':
      return ['day'];
    case 'month':
      return ['day', 'week'];
    case 'sixMonths':
    case 'year':
      return ['month', 'week'];
    case 'all': {
      const range = fullRange('all', today, entries);
      const months = monthsBetween(range);
      if (yearOf(range.from) === yearOf(range.to)) return ['month'];
      if (months <= 12) return ['month', 'year'];
      return months <= 36 ? ['year', 'month'] : ['year'];
    }
  }
}

const groupKey: Record<Group, (day: string) => string> = {
  day: (day) => day,
  week: startOfWeek,
  month: monthOf,
  year: yearOf,
};

const nextKey: Record<Group, (key: string) => string> = {
  day: (key) => addDays(key, 1),
  week: (key) => addDays(key, 7),
  month: (key) => addMonths(key, 1),
  year: (key) => String(Number(key) + 1),
};

interface BucketOptions {
  back?: number;
  group?: Group;
}

/** One bar for every day, week, month or year of a period, also the empty ones and those to come. */
export function buckets(
  key: RangeKey, metric: Metric, entries: readonly DrinkEntry[], today: string,
  { back = 0, group = groupsFor(key, today, entries)[0] }: BucketOptions = {},
): Bucket[] {
  const range = fullRange(key, today, entries, back);
  const sums = sumBy(inRange(entries, upTo(range, today)), metric, (e) => groupKey[group](e.localDate));
  const last = groupKey[group](range.to);
  const keys: string[] = [];
  for (let k = groupKey[group](range.from); k <= last; k = nextKey[group](k)) keys.push(k);
  return keys.map((k) => ({ key: k, ...labelsOf(k, group, range, keys.length), value: sums.get(k) ?? 0 }));
}

function labelsOf(key: string, group: Group, range: DateRange, count: number): Pick<Bucket, 'label' | 'title'> {
  if (group === 'year') return { label: key, title: key };
  if (group === 'month') {
    const name = MONTHS[Number(key.slice(5)) - 1];
    const label = count > 12 ? (key.endsWith('-01') ? yearOf(key) : '') : name.slice(0, count > 7 ? 1 : 3);
    return { label, title: monthLabel(key) };
  }
  const n = Number(key.slice(8));
  if (group === 'day') {
    const weekday = WEEKDAYS[weekdayIndex(key)];
    return {
      label: count <= 7 ? weekday.slice(0, 3) : n === 1 || n % 5 === 0 ? String(n) : '',
      title: `${weekday} ${n} ${monthLabel(monthOf(key), false)}`,
    };
  }
  // Weeks are cut at the edges of the period, and the title says so.
  const from = key < range.from ? range.from : key;
  const end = addDays(key, 6);
  const to = end > range.to ? range.to : end;
  const title = rangeLabel(from, to);
  if (count <= 7) return { label: from === to ? String(Number(from.slice(8))) : `${Number(from.slice(8))}–${Number(to.slice(8))}`, title };
  const startsMonth = Number(to.slice(8)) <= 7 && to.slice(0, 7) <= monthOf(range.to);
  return { label: startsMonth ? MONTHS[Number(to.slice(5, 7)) - 1].slice(0, count > 30 ? 1 : 3) : '', title };
}

/** The name of a period, for the bar where people step through them. */
export function periodTitle(key: RangeKey, today: string, entries: readonly DrinkEntry[], back = 0): string {
  const { from, to } = fullRange(key, today, entries, back);
  switch (key) {
    case 'week':
      return back === 0 ? 'This week' : back === 1 ? 'Last week' : rangeLabel(from, to);
    case 'month':
      return monthLabel(monthOf(from));
    case 'sixMonths':
      return rangeLabel(from, to, true);
    case 'year':
      return yearOf(from);
    case 'all':
      return 'All time';
  }
}

function rank(
  entries: readonly DrinkEntry[], metric: Metric, keyOf: (e: DrinkEntry) => string, labelOf: (e: DrinkEntry) => string,
): Ranked[] {
  const map = new Map<string, { entry: DrinkEntry; count: number; spend: number; caffeine: number }>();
  for (const e of entries) {
    const key = keyOf(e);
    const item = map.get(key) ?? { entry: e, count: 0, spend: 0, caffeine: 0 };
    item.count++;
    item.spend += toMinor(e.price ?? 0);
    item.caffeine += e.caffeineMg ?? 0;
    if (e.consumedAt > item.entry.consumedAt) item.entry = e;
    map.set(key, item);
  }
  const items = [...map].map(([key, { entry, count, spend, caffeine }]) => ({
    key, count, label: labelOf(entry), spend: spend / 100, sample: entry.product,
    value: { drinks: count, spend: spend / 100, caffeine }[metric],
  }));
  const whole = items.reduce((sum, i) => sum + i.value, 0);
  return items
    // In a list of spending, a drink without a price has nothing to show.
    .filter((i) => i.value > 0)
    .map((i) => ({ ...i, share: i.value / whole }))
    // Ties go to the name, so the order never flickers between renders.
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export const productKey = (e: DrinkEntry) => e.productId ?? `${e.product.brand}|${e.product.name}`;

export const rankBrands = (entries: readonly DrinkEntry[], metric: Metric = 'drinks') =>
  rank(entries, metric, (e) => e.product.brand, (e) => e.product.brand);

export const rankProducts = (entries: readonly DrinkEntry[], metric: Metric = 'drinks') =>
  rank(entries, metric, productKey, (e) => e.product.name);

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

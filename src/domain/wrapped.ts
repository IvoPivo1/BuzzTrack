import { collectibleEntries, completion, summariseCollection } from './collection';
import { addDays, addMonths, daysInclusive, endOfMonth, monthOf, MONTHS, startOfMonth, yearOf } from './dates';
import {
  activeDays, averages, buckets, byWeekday, firstDate, inRange, productKey, rankBrands, rankProducts, totals,
  type Bucket, type Ranked, type Totals,
} from './stats';
import type { Currency, DrinkEntry, Product, ProductSnapshot } from './types';

/** Fewer drinks than this don't make a year or a month worth telling. */
export const MIN_WRAPPED_DRINKS = 3;

/** The biggest of something, and what it shares that place with. */
export interface Winner<T> {
  item: T;
  /** Others with exactly the same count. A tie is shown as a tie. */
  tied: T[];
}

export interface DayDot {
  date: string;
  /** null when nothing was logged. Drinks without a caffeine figure count as 0 here. */
  caffeineMg: number | null;
}

export interface Wrapped {
  /** "2026" for a year, "2026-12" for a month. */
  period: string;
  kind: 'year' | 'month';
  year: string;
  /** What the period is called: "2026" or "December". */
  name: string;
  /** Last day counted. */
  through: string;
  /** The period isn't over yet. */
  running: boolean;
  isSample: boolean;
  totals: Totals;
  /** What the amounts are in. */
  currency: Currency;
  /** Days since the first drink ever logged, within the period. */
  days: number;
  perDay: number;
  /** null with less than a week of days, where it would be a guess. */
  perWeek: number | null;
  /** Average over the days counted. null when no caffeine is known. */
  caffeinePerDay: number | null;
  pricePerDrink: number | null;
  /** Every day of the period up to `through`. */
  dots: DayDot[];
  /** Every drink of the period, oldest first. */
  cans: ProductSnapshot[];
  brands: Ranked[];
  /** Drinks with a price only, so that counts and amounts belong together. */
  brandsBySpend: Ranked[];
  brand: Winner<Ranked>;
  products: Ranked[];
  product: Winner<Ranked>;
  /** First and last day the favourite was drunk in the period. */
  productDates: { first: string; last: string };
  months: Bucket[];
  month: Winner<Bucket>;
  weekdays: Bucket[];
  weekday: Winner<Bucket>;
  collection: {
    /** Different drinks in the period, own drinks included. */
    different: number;
    /** Drinks never logged before the period. */
    newFinds: number;
    /** Found in the shared catalogue by the end of the period. */
    discovered: number;
    catalogueSize: number;
    completion: number;
    /** Ids behind `discovered`. */
    foundIds: ReadonlySet<string>;
  };
}

export interface WrappedYear {
  year: string;
  drinks: number;
  running: boolean;
  ready: boolean;
}

/**
 * Recaps are worked out from the log and never stored, so an old year is always there and a
 * corrected drink corrects its recap. Newest first, and this year also when it is empty.
 */
export function wrappedYears(entries: readonly DrinkEntry[], today: string): WrappedYear[] {
  const counts = new Map<string, number>([[yearOf(today), 0]]);
  for (const e of collectibleEntries(entries)) {
    const year = yearOf(e.localDate);
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([year, drinks]) => ({ year, drinks, running: isRunning(year, today), ready: drinks >= MIN_WRAPPED_DRINKS }));
}

export interface WrappedMonth {
  /** YYYY-MM */
  month: string;
  drinks: number;
  running: boolean;
}

/** Months with enough drinks for a recap, newest first. */
export function wrappedMonths(entries: readonly DrinkEntry[], today: string): WrappedMonth[] {
  const counts = new Map<string, number>();
  for (const e of collectibleEntries(entries)) counts.set(monthOf(e.localDate), (counts.get(monthOf(e.localDate)) ?? 0) + 1);
  return [...counts]
    .filter(([, drinks]) => drinks >= MIN_WRAPPED_DRINKS)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, drinks]) => ({ month, drinks, running: isRunning(month, today) }));
}

/** How long Home points at the month that just ended. */
const FRESH_DAYS = 7;

/** The month that ended in the last week, when it has a recap. Sample drinks don't get one announced. */
export function freshMonth(entries: readonly DrinkEntry[], today: string): string | null {
  if (Number(today.slice(8)) > FRESH_DAYS || entries.every((e) => e.isSample)) return null;
  const last = addMonths(monthOf(today), -1);
  return wrappedMonths(entries, today).some((m) => m.month === last) ? last : null;
}

const isMonth = (period: string) => period.length === 7;
const boundsOf = (period: string) =>
  isMonth(period) ? { from: startOfMonth(period), to: endOfMonth(period) } : { from: `${period}-01-01`, to: `${period}-12-31` };

/** On its last day a year or month counts as told. */
const isRunning = (period: string, today: string) => today.startsWith(period) && today !== boundsOf(period).to;

function winner<T extends { value: number }>(items: readonly T[]): Winner<T> | null {
  const best = items.reduce<T | null>((top, i) => (top === null || i.value > top.value ? i : top), null);
  if (best === null || best.value === 0) return null;
  return { item: best, tied: items.filter((i) => i !== best && i.value === best.value) };
}

/**
 * Everything the recap says about a year or a month, or null when there are too few drinks for one.
 * Prices in another currency than `currency` have to be taken out before.
 */
export function buildWrapped(
  entries: readonly DrinkEntry[], catalogue: readonly Product[], period: string, today: string, currency: Currency,
): Wrapped | null {
  // Sample drinks never mix with real ones: the recap is either all real or marked as a sample.
  const log = collectibleEntries(entries);
  const running = isRunning(period, today);
  const bounds = boundsOf(period);
  const range = { from: bounds.from, to: running ? today : bounds.to };
  const kind = isMonth(period) ? 'month' : 'year';
  const selected = inRange(log, range);
  if (selected.length < MIN_WRAPPED_DRINKS) return null;

  const sum = totals(selected);
  const days = activeDays(range, firstDate(log));
  const average = averages(sum, days);
  const brands = rankBrands(selected);
  const products = rankProducts(selected);
  const months = buckets('year', 'drinks', selected, range.to, { group: 'month' });
  const weekdays = byWeekday(selected);
  const brand = winner(brands);
  const product = winner(products);
  const month = winner(months);
  const weekday = winner(weekdays);
  if (!brand || !product || !month || !weekday) return null;

  const perDate = new Map<string, number>();
  for (const e of selected) perDate.set(e.localDate, (perDate.get(e.localDate) ?? 0) + (e.caffeineMg ?? 0));
  const favourite = selected.filter((e) => productKey(e) === product.item.key).map((e) => e.localDate).sort();

  const byEnd = summariseCollection(log.filter((e) => e.localDate <= range.to), catalogue);
  const active = new Set(catalogue.filter((p) => p.active).map((p) => p.id));

  return {
    period, kind, year: yearOf(period), name: kind === 'month' ? MONTHS[Number(period.slice(5)) - 1] : period,
    running, currency, through: range.to, isSample: selected[0].isSample,
    totals: sum, days,
    perDay: average.perDay,
    perWeek: days >= 7 ? average.perWeek : null,
    caffeinePerDay: sum.unknownCaffeine < sum.drinks ? sum.caffeineMg / days : null,
    pricePerDrink: average.pricePerDrink,
    dots: Array.from({ length: daysInclusive(range.from, range.to) }, (_, i) => {
      const date = addDays(range.from, i);
      return { date, caffeineMg: perDate.get(date) ?? null };
    }),
    cans: [...selected].sort((a, b) => a.consumedAt.localeCompare(b.consumedAt)).map((e) => e.product),
    brands, brandsBySpend: rankBrands(selected.filter((e) => e.price !== null), 'spend'), brand, products, product,
    productDates: { first: favourite[0], last: favourite[favourite.length - 1] },
    months, month, weekdays, weekday,
    collection: {
      different: products.length,
      newFinds: byEnd.items.filter((i) => i.firstDate.startsWith(period)).length,
      discovered: byEnd.discovered,
      catalogueSize: byEnd.catalogueSize,
      completion: completion(byEnd),
      foundIds: new Set(byEnd.items.flatMap((i) => (i.productId !== null && active.has(i.productId) ? [i.productId] : []))),
    },
  };
}

export type SlideId =
  | 'intro' | 'drinks' | 'caffeine' | 'volume' | 'money' | 'brand' | 'product' | 'month' | 'habits' | 'collection' | 'summary';

/** Short enough to watch every month. */
const MONTH_SLIDES: readonly SlideId[] = ['intro', 'drinks', 'caffeine', 'money', 'product', 'summary'];

/** The slides a period has something to say on. One without figures is left out rather than filled in. */
export function slidesOf(w: Wrapped): SlideId[] {
  const known: Partial<Record<SlideId, boolean>> = {
    caffeine: w.caffeinePerDay !== null,
    money: w.pricePerDrink !== null,
    habits: w.perWeek !== null,
  };
  const all: readonly SlideId[] = w.kind === 'month' ? MONTH_SLIDES : [
    'intro', 'drinks', 'caffeine', 'volume', 'money', 'brand', 'product', 'month', 'habits', 'collection', 'summary',
  ];
  return all.filter((id) => known[id] ?? true);
}

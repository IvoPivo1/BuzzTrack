import { endOfMonth } from '@/domain/dates';
import { productKey, type DateRange } from '@/domain/stats';
import type { DrinkEntry } from '@/domain/types';

export type Period = { kind: 'month' } | { kind: 'year'; year: string } | { kind: 'all' } | ({ kind: 'range' } & DateRange);

export interface HistoryFilter {
  brand: string | null;
  product: string | null;
  period: Period;
}

export const NO_FILTER: HistoryFilter = { brand: null, product: null, period: { kind: 'month' } };

export function activeFilterCount(f: HistoryFilter): number {
  return Number(f.brand !== null) + Number(f.product !== null) + Number(f.period.kind !== 'month');
}

export function applyFilter(entries: readonly DrinkEntry[], f: HistoryFilter, month: string): DrinkEntry[] {
  const range = periodRange(f.period, month);
  return entries.filter(
    (e) =>
      (range === null || (e.localDate >= range.from && e.localDate <= range.to)) &&
      (f.brand === null || e.product.brand === f.brand) &&
      (f.product === null || productKey(e) === f.product),
  );
}

function periodRange(period: Period, month: string): DateRange | null {
  switch (period.kind) {
    case 'month':
      return { from: `${month}-01`, to: endOfMonth(month) };
    case 'year':
      return { from: `${period.year}-01-01`, to: `${period.year}-12-31` };
    case 'range':
      return { from: period.from, to: period.to };
    case 'all':
      return null;
  }
}

export interface DaySection {
  date: string;
  data: DrinkEntry[];
}

/** Expects entries sorted newest first. */
export function groupByDay(entries: readonly DrinkEntry[]): DaySection[] {
  const sections: DaySection[] = [];
  for (const e of entries) {
    const last = sections[sections.length - 1];
    if (last?.date === e.localDate) last.data.push(e);
    else sections.push({ date: e.localDate, data: [e] });
  }
  return sections;
}

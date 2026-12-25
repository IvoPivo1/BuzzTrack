import { sameDayInYear, yearOf } from './dates';
import {
  activeDays, averages, buckets, firstDate, inRange, rankBrands, rankProducts, totals,
  type Averages, type Bucket, type Metric, type Ranked, type Totals,
} from './stats';
import type { DrinkEntry } from './types';

export interface YearSide {
  year: string;
  totals: Totals;
  averages: Averages;
  /** Days the averages are based on. */
  days: number;
  differentDrinks: number;
  topBrand: Ranked | undefined;
  topProduct: Ranked | undefined;
  /** First logged day, when that is later than 1 January. The year is then only partly covered. */
  startsOn: string | null;
}

export interface YearComparison {
  /** The earlier year first. */
  sides: [YearSide, YearSide];
  /** Last day counted in both years, when one of them is still running. Otherwise null. */
  through: string | null;
}

/** Years with drinks in them, newest first. */
export function loggedYears(entries: readonly DrinkEntry[]): string[] {
  return [...new Set(entries.map((e) => yearOf(e.localDate)))].sort().reverse();
}

/** Two years side by side. A running year is only held against the same stretch of the other one. */
export function compareYears(entries: readonly DrinkEntry[], one: string, other: string, today: string): YearComparison {
  const running = [one, other].includes(yearOf(today)) && !today.endsWith('-12-31');
  const first = firstDate(entries);
  const side = (year: string): YearSide => {
    const range = { from: `${year}-01-01`, to: running ? sameDayInYear(today, year) : `${year}-12-31` };
    const selected = inRange(entries, range);
    const sum = totals(selected);
    const days = activeDays(range, first);
    const products = rankProducts(selected);
    return {
      year, days, totals: sum, averages: averages(sum, days), differentDrinks: products.length,
      topBrand: rankBrands(selected)[0], topProduct: products[0],
      startsOn: first !== null && yearOf(first) === year && first > range.from ? first : null,
    };
  };
  const [a, b] = [one, other].sort();
  return { sides: [side(a), side(b)], through: running ? today : null };
}

/** January to December, cut at the same day as the comparison. */
export function monthsOf(entries: readonly DrinkEntry[], year: string, metric: Metric, through: string | null): Bucket[] {
  const end = through === null ? `${year}-12-31` : sameDayInYear(through, year);
  return buckets('year', metric, entries, end, { group: 'month' });
}

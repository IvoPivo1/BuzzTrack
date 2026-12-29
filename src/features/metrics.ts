import { formatMg, formatMoneyTotal, plural } from '@/domain/format';
import { totalOf, type Metric, type Totals } from '@/domain/stats';
import type { Currency } from '@/domain/types';

export const METRIC_OPTIONS = [
  { value: 'drinks', label: 'Drinks' },
  { value: 'caffeine', label: 'Caffeine' },
  { value: 'spend', label: 'Spending' },
] as const satisfies readonly { value: Metric; label: string }[];

export const metricFormat = (metric: Metric, currency: Currency): ((value: number) => string) =>
  ({
    drinks: (v: number) => plural(v, 'drink'),
    caffeine: formatMg,
    spend: (v: number) => formatMoneyTotal(v, currency),
  })[metric];

export const metricTotal = (t: Totals, metric: Metric, currency: Currency): string => metricFormat(metric, currency)(totalOf(t, metric));

/** "3 drinks more than", "40 kr less than" or "as many as". States a difference without judging it. */
export function differencePhrase(now: number, then: number, metric: Metric, currency: Currency): string {
  const difference = metric === 'spend' ? Math.round((now - then) * 100) / 100 : Math.round(now - then);
  if (difference === 0) return metric === 'drinks' ? 'as many as' : 'as much as';
  const amount = metricFormat(metric, currency)(Math.abs(difference));
  return `${amount} ${difference > 0 ? 'more' : metric === 'drinks' ? 'fewer' : 'less'} than`;
}

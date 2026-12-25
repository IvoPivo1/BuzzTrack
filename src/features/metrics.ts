import { formatMg, formatMoneyTotal, plural } from '@/domain/format';
import type { Metric, Totals } from '@/domain/stats';

export const METRIC_OPTIONS = [
  { value: 'drinks', label: 'Drinks' },
  { value: 'caffeine', label: 'Caffeine' },
  { value: 'spend', label: 'Spending' },
] as const satisfies readonly { value: Metric; label: string }[];

export const metricFormat: Record<Metric, (value: number) => string> = {
  drinks: (v) => plural(v, 'drink'),
  caffeine: formatMg,
  spend: (v) => formatMoneyTotal(v),
};

export function metricTotal(t: Totals, metric: Metric): string {
  return metricFormat[metric]({ drinks: t.drinks, caffeine: t.caffeineMg, spend: t.spend }[metric]);
}

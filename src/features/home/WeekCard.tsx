import { useState } from 'react';

import { BarChart } from '@/components/charts/BarChart';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { formatNumber } from '@/domain/format';
import { activeDays, averages, buckets, firstDate, inRange, resolveRange, totals, type Metric } from '@/domain/stats';
import type { Currency, DrinkEntry } from '@/domain/types';
import { METRIC_OPTIONS, metricFormat, metricTotal } from '@/features/metrics';

export function WeekCard({ entries, today, currency }: { entries: readonly DrinkEntry[]; today: string; currency: Currency }) {
  const [metric, setMetric] = useState<Metric>('drinks');
  const range = resolveRange('week', today, entries);
  const week = totals(inRange(entries, range));
  const perDay = averages(week, activeDays(range, firstDate(entries))).perDay;
  return (
    <Card>
      <Segmented label="Show" options={METRIC_OPTIONS} value={metric} onChange={setMetric} />
      <BarChart
        key={metric}
        buckets={buckets('week', metric, entries, today)}
        format={metricFormat(metric, currency)}
        summary={{ value: metricTotal(week, metric, currency), label: `This week, ${formatNumber(perDay, 1)} drinks a day on average` }}
      />
    </Card>
  );
}

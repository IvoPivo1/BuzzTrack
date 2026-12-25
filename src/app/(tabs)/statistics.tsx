import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/BarChart';
import { ShareBars } from '@/components/charts/ShareBars';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Segmented } from '@/components/ui/Segmented';
import { StatRow } from '@/components/ui/StatRow';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { daysInclusive } from '@/domain/dates';
import { formatMg, formatMoney, formatMoneyTotal, formatNumber, formatVolume, plural } from '@/domain/format';
import {
  activeDays, averages, buckets, byWeekday, firstDate, inRange, mostActiveMonth, peak, priciest,
  rankBrands, rankProducts, resolveRange, totals, type Metric, type RangeKey,
} from '@/domain/stats';
import { METRIC_OPTIONS, metricFormat, metricTotal } from '@/features/metrics';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { space } from '@/theme/tokens';

const RANGES = [
  { value: 'week', label: 'Week', phrase: 'this week' },
  { value: 'month', label: 'Month', phrase: 'this month' },
  { value: 'sixMonths', label: '6 mo', phrase: 'in the last six months' },
  { value: 'year', label: 'Year', phrase: 'this year' },
  { value: 'all', label: 'All', phrase: 'in total' },
] as const satisfies readonly { value: RangeKey; label: string; phrase: string }[];

const isRange = (value: unknown): value is RangeKey => RANGES.some((r) => r.value === value);

export default function Statistics() {
  const params = useLocalSearchParams<{ range?: string }>();
  const today = useToday();
  const { entries } = useAppData();
  const [metric, setMetric] = useState<Metric>('drinks');
  const range: RangeKey = isRange(params.range) ? params.range : 'month';
  const setRange = (value: RangeKey) => router.setParams({ range: value });

  const stats = useMemo(() => {
    const period = resolveRange(range, today, entries);
    const selected = inRange(entries, period);
    const sum = totals(selected);
    const days = activeDays(period, firstDate(entries));
    return {
      selected, sum, days,
      average: averages(sum, days),
      brands: rankBrands(selected),
      products: rankProducts(selected),
      weekdays: byWeekday(selected),
      month: mostActiveMonth(selected),
      priciest: priciest(selected),
      periodDays: daysInclusive(period.from, period.to),
    };
  }, [entries, range, today]);

  const { sum, average, brands, products, weekdays } = stats;
  const phrase = RANGES.find((r) => r.value === range)?.phrase ?? '';
  const topDay = peak(weekdays);
  // Weekly and monthly averages from a few days of data would be guesses.
  const enoughForWeeks = stats.days >= 7;
  const enoughForMonths = stats.days >= 28;
  const priced = sum.drinks - sum.unknownPrice;

  return (
    <Screen title="Statistics" tabbed>
      <Segmented label="Period" options={RANGES} value={range} onChange={setRange} />
      {sum.drinks === 0 ? (
        <EmptyState
          title={`No drinks ${phrase}`}
          message="Log a drink, or choose a longer period above."
          action={{ label: 'Log a drink', onPress: () => router.push('/log') }}
        />
      ) : (
        <>
          <Card>
            <Segmented label="Show" options={METRIC_OPTIONS} value={metric} onChange={setMetric} />
            <BarChart
              key={`${range}-${metric}`}
              buckets={buckets(range, metric, entries, today)}
              format={metricFormat[metric]}
              summary={{ value: metricTotal(sum, metric), label: `${METRIC_OPTIONS.find((m) => m.value === metric)?.label} ${phrase}` }}
              height={176}
            />
          </Card>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            <StatTile label="Drinks" value={formatNumber(sum.drinks)} detail={`${formatNumber(average.perDay, 1)} a day`} />
            <StatTile
              label="Caffeine"
              value={formatMg(sum.caffeineMg)}
              detail={sum.unknownCaffeine ? `${plural(sum.unknownCaffeine, 'drink')} not counted` : `${formatMg(sum.caffeineMg / stats.days)} a day`}
            />
            <StatTile label="Volume" value={formatVolume(sum.volumeMl)} detail={`${formatVolume(sum.volumeMl / sum.drinks)} per drink`} />
            <StatTile
              label="Spent"
              value={priced ? formatMoneyTotal(sum.spend) : 'No prices'}
              detail={sum.unknownPrice ? `${plural(sum.unknownPrice, 'drink')} without a price` : 'Every drink priced'}
            />
          </View>

          <Section title="Brands">
            <Card>
              <ShareBars items={brands} detail={(b) => `${plural(b.count, 'drink')}, ${formatMoneyTotal(b.spend)}`} />
            </Card>
          </Section>

          <Section title="Drinks">
            <Card>
              <ShareBars items={products} detail={(p) => `${p.sample.brand}, ${plural(p.count, 'drink')}`} />
            </Card>
          </Section>

          {enoughForWeeks ? (
            <Section title="Days of the week">
              <Card>
                <BarChart
                  key={range}
                  buckets={weekdays}
                  format={metricFormat.drinks}
                  summary={{ value: topDay?.title ?? '', label: 'Your most active day' }}
                  height={120}
                />
              </Card>
            </Section>
          ) : null}

          <Section title="Averages and money">
            <Card style={{ gap: 0, paddingVertical: space.xs }}>
              {enoughForWeeks ? <StatRow label="Drinks per week" value={formatNumber(average.perWeek, 1)} /> : null}
              {enoughForMonths ? <StatRow label="Drinks per month" value={formatNumber(average.perMonth, 1)} /> : null}
              {enoughForWeeks && priced ? <StatRow label="Spent per week" value={formatMoney(Math.round(average.spendPerWeek))} /> : null}
              {enoughForMonths && priced ? <StatRow label="Spent per month" value={formatMoney(Math.round(average.spendPerMonth))} /> : null}
              {stats.periodDays > 31 && stats.month ? (
                <StatRow label="Most active month" value={stats.month.title} detail={plural(stats.month.value, 'drink')} />
              ) : null}
              {stats.priciest?.price != null ? (
                <StatRow label="Most expensive drink" value={formatMoney(stats.priciest.price)} detail={stats.priciest.product.name} />
              ) : null}
              <StatRow label="Average price" value={average.pricePerDrink === null ? 'No prices yet' : formatMoney(average.pricePerDrink)} last />
            </Card>
            <Text variant="small" tone="textMuted">
              Averages count {plural(stats.days, 'day')}, starting from the first drink you logged.
            </Text>
          </Section>
        </>
      )}
    </Screen>
  );
}

import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { BarChart } from '@/components/charts/BarChart';
import { ShareBars } from '@/components/charts/ShareBars';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { PeriodStepper } from '@/components/ui/PeriodStepper';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Segmented } from '@/components/ui/Segmented';
import { StatRow } from '@/components/ui/StatRow';
import { StatTile } from '@/components/ui/StatTile';
import { Text } from '@/components/ui/Text';
import { daysInclusive, yearOf } from '@/domain/dates';
import { formatMg, formatMoney, formatMoneyTotal, formatNumber, formatVolume, plural } from '@/domain/format';
import {
  activeDays, averages, buckets, byWeekday, firstDate, groupsFor, inRange, mostActiveMonth, peak, periodTitle, previousRange,
  priciest, rankBrands, rankProducts, resolveRange, totalOf, totals, type Group, type Metric, type RangeKey, type Ranked,
} from '@/domain/stats';
import { differencePhrase, METRIC_OPTIONS, metricFormat, metricTotal } from '@/features/metrics';
import { WrappedBanner } from '@/features/wrapped/WrappedBanner';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { space } from '@/theme/tokens';

const RANGES = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'sixMonths', label: '6 mo' },
  { value: 'year', label: 'Year' },
  { value: 'all', label: 'All' },
] as const satisfies readonly { value: RangeKey; label: string }[];

const GROUP_LABEL: Record<Group, string> = { day: 'By day', week: 'By week', month: 'By month', year: 'By year' };

/** What the period before is called while the current one is still running, and once it is over. */
const BEFORE: Record<RangeKey, { running: string; over: string }> = {
  week: { running: 'the same days last week', over: 'the week before' },
  month: { running: 'the same days last month', over: 'the month before' },
  sixMonths: { running: 'the same stretch of the six months before', over: 'the six months before' },
  year: { running: 'the same time last year', over: 'the year before' },
  all: { running: '', over: '' },
};

const isRange = (value: unknown): value is RangeKey => RANGES.some((r) => r.value === value);

export default function Statistics() {
  const params = useLocalSearchParams<{ range?: string }>();
  const today = useToday();
  const { entries: all, priced: entries, preferences: { currency } } = useAppData();
  const [metric, setMetric] = useState<Metric>('drinks');
  const range: RangeKey = isRange(params.range) ? params.range : 'month';
  const [back, setBack] = useState(0);
  const [group, setGroup] = useState<Group | null>(null);
  const setRange = (value: RangeKey) => {
    setBack(0);
    setGroup(null);
    router.setParams({ range: value });
  };

  const stats = useMemo(() => {
    const period = resolveRange(range, today, entries, back);
    const selected = inRange(entries, period);
    const sum = totals(selected);
    const first = firstDate(entries);
    const days = activeDays(period, first);
    const before = previousRange(range, today, entries, back);
    return {
      selected, sum, days,
      average: averages(sum, days),
      previous: before && totals(inRange(entries, before)),
      weekdays: byWeekday(selected),
      month: mostActiveMonth(selected),
      priciest: priciest(selected),
      periodDays: daysInclusive(period.from, period.to),
      canGoBack: range !== 'all' && first !== null && first < period.from,
    };
  }, [entries, range, today, back]);
  const brands = useMemo(() => rankBrands(stats.selected, metric), [stats, metric]);
  const products = useMemo(() => rankProducts(stats.selected, metric), [stats, metric]);
  const thisYear = useMemo(() => {
    const selected = inRange(entries, resolveRange('year', today, entries));
    return { totals: totals(selected), cans: rankProducts(selected).map((p) => p.sample) };
  }, [entries, today]);

  const { sum, average, weekdays } = stats;
  const title = periodTitle(range, today, entries, back);
  const groups = groupsFor(range, today, entries);
  const by = group !== null && groups.includes(group) ? group : groups[0];
  const chart = buckets(range, metric, entries, today, { back, group: by });
  const topDay = peak(weekdays);
  const amount = (item: Ranked) =>
    metric === 'drinks' ? plural(item.count, 'drink') : `${metricFormat(metric, currency)(item.value)}, ${plural(item.count, 'drink')}`;
  // Weekly and monthly averages from a few days of data would be guesses.
  const enoughForWeeks = stats.days >= 7;
  const enoughForMonths = stats.days >= 28;
  // Says why a price is missing from the sum when it was paid in something else.
  const mixed = entries !== all;
  const priced = sum.drinks - sum.unknownPrice;

  return (
    <Screen title="Statistics" tabbed>
      <Segmented label="Period" options={RANGES} value={range} onChange={setRange} />
      {range !== 'all' ? (
        <PeriodStepper
          title={title}
          onEarlier={stats.canGoBack ? () => setBack(back + 1) : undefined}
          onLater={back > 0 ? () => setBack(back - 1) : undefined}
        />
      ) : null}
      {sum.drinks === 0 ? (
        <EmptyState
          title="No drinks here"
          message={stats.canGoBack ? 'Nothing was logged in this period. Step back, or choose a longer one above.' : 'Log a drink, or choose a longer period above.'}
          action={{ label: 'Log a drink', onPress: () => router.push('/log') }}
        />
      ) : (
        <>
          <Card>
            <Segmented label="Show" options={METRIC_OPTIONS} value={metric} onChange={setMetric} />
            <BarChart
              key={`${range}-${back}-${by}-${metric}`}
              buckets={chart}
              format={metricFormat(metric, currency)}
              summary={{ value: metricTotal(sum, metric, currency), label: title }}
              height={176}
            />
            {groups.length > 1 ? (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                {groups.map((g) => (
                  <Chip key={g} label={GROUP_LABEL[g]} selected={g === by} onPress={() => setGroup(g)} />
                ))}
              </View>
            ) : null}
            {stats.previous ? (
              <Text variant="small" tone="textMuted">
                That is {differencePhrase(totalOf(sum, metric), totalOf(stats.previous, metric), metric, currency)}{' '}
                {back === 0 ? BEFORE[range].running : BEFORE[range].over}, {metricTotal(stats.previous, metric, currency)}.
              </Text>
            ) : null}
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
              value={priced ? formatMoneyTotal(sum.spend, currency) : 'No prices'}
              detail={sum.unknownPrice ? `${plural(sum.unknownPrice, 'drink')} without a price${mixed ? ` in ${currency}` : ''}` : 'Every drink priced'}
            />
          </View>

          {brands.length > 0 ? (
            <>
              <Section title={{ drinks: 'Brands', caffeine: 'Caffeine by brand', spend: 'Spending by brand' }[metric]}>
                <Card>
                  <ShareBars key={`${range}-${back}-${metric}`} items={brands} detail={amount} noun={{ one: 'brand', many: 'brands' }} />
                </Card>
              </Section>
              <Section title={{ drinks: 'Drinks', caffeine: 'Caffeine by drink', spend: 'Spending by drink' }[metric]}>
                <Card>
                  <ShareBars
                    key={`${range}-${back}-${metric}`}
                    items={products}
                    detail={(p) => `${p.sample.brand}, ${amount(p)}`}
                    noun={{ one: 'drink', many: 'drinks' }}
                  />
                </Card>
              </Section>
            </>
          ) : null}

          {enoughForWeeks ? (
            <Section title="Days of the week">
              <Card>
                <BarChart
                  key={`${range}-${back}`}
                  buckets={weekdays}
                  format={metricFormat('drinks', currency)}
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
              {enoughForWeeks && priced ? <StatRow label="Spent per week" value={formatMoney(Math.round(average.spendPerWeek), currency)} /> : null}
              {enoughForMonths && priced ? <StatRow label="Spent per month" value={formatMoney(Math.round(average.spendPerMonth), currency)} /> : null}
              {stats.periodDays > 31 && stats.month ? (
                <StatRow label="Most active month" value={stats.month.title} detail={plural(stats.month.value, 'drink')} />
              ) : null}
              {stats.priciest?.price != null ? (
                <StatRow label="Most expensive drink" value={formatMoney(stats.priciest.price, currency)} detail={stats.priciest.product.name} />
              ) : null}
              <StatRow label="Average price" value={average.pricePerDrink === null ? 'No prices yet' : formatMoney(average.pricePerDrink, currency)} last />
            </Card>
            <Text variant="small" tone="textMuted">
              Averages count {plural(stats.days, 'day')}, starting from the first drink you logged.
            </Text>
          </Section>
        </>
      )}
      {entries.length > 0 ? (
        <Section title="Your years" action={{ label: 'Compare years', onPress: () => router.push('/compare') }}>
          <WrappedBanner year={yearOf(today)} totals={thisYear.totals} cans={thisYear.cans} />
        </Section>
      ) : null}
    </Screen>
  );
}

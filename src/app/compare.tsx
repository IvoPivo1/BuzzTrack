import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PairedBarChart } from '@/components/charts/PairedBarChart';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { Text } from '@/components/ui/Text';
import { compareYears, loggedYears, monthsOf, type YearSide } from '@/domain/compare';
import { dayLabel, longDay, yearOf } from '@/domain/dates';
import { formatMg, formatMoney, formatMoneyTotal, formatNumber, formatVolume, plural } from '@/domain/format';
import type { Metric } from '@/domain/stats';
import type { Currency } from '@/domain/types';
import { METRIC_OPTIONS, metricFormat, metricTotal } from '@/features/metrics';
import { goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const NONE = 'None';

/** Averages from a few days would be guesses, as on the Statistics tab. */
const ROWS: readonly { label: string; value: (s: YearSide, currency: Currency) => string }[] = [
  { label: 'Drinks', value: (s) => formatNumber(s.totals.drinks) },
  { label: 'A week', value: (s) => (s.days >= 7 ? formatNumber(s.averages.perWeek, 1) : 'Too early') },
  { label: 'Caffeine', value: (s) => formatMg(s.totals.caffeineMg) },
  { label: 'Volume', value: (s) => formatVolume(s.totals.volumeMl) },
  { label: 'Spent', value: (s, currency) => (s.averages.pricePerDrink === null ? 'No prices' : formatMoneyTotal(s.totals.spend, currency)) },
  { label: 'Average price', value: (s, currency) => (s.averages.pricePerDrink === null ? 'No prices' : formatMoney(s.averages.pricePerDrink, currency)) },
  { label: 'Different drinks', value: (s) => formatNumber(s.differentDrinks) },
  { label: 'Top brand', value: (s) => s.topBrand?.label ?? NONE },
  { label: 'Top drink', value: (s) => s.topProduct?.label ?? NONE },
];

export default function Compare() {
  const today = useToday();
  const { priced: entries, preferences: { currency } } = useAppData();
  const params = useLocalSearchParams<{ year?: string }>();
  const years = useMemo(() => loggedYears(entries), [entries]);
  const start = params.year && years.includes(params.year) ? params.year : years[0];
  const [pair, setPair] = useState<readonly [string, string] | null>(null);
  const [metric, setMetric] = useState<Metric>('drinks');
  // The year asked for, next to the one before it, or after it for the oldest.
  const place = years.indexOf(start);
  const chosen = pair && pair.every((y) => years.includes(y)) ? pair : ([start, years[place + 1] ?? years[place - 1]] as const);
  const close = <IconButton icon="close" label="Close" onPress={goBack} />;

  const comparison = years.length < 2 ? null : compareYears(entries, chosen[0], chosen[1], today);

  if (!comparison) {
    return (
      <Screen title="Compare years" action={close}>
        <EmptyState
          title="Only one year so far"
          message={`Your log only has drinks from ${years[0] ?? yearOf(today)}. As soon as it has two different years, they meet here. You can also log older drinks by changing their date.`}
          action={{ label: 'Log a drink', onPress: () => router.push('/log') }}
        />
      </Screen>
    );
  }

  const { sides, through } = comparison;
  const months = monthsOf(entries, sides[0].year, metric, through);
  const chartSide = (s: YearSide) => ({
    name: s.year,
    values: monthsOf(entries, s.year, metric, through).map((b) => b.value),
    total: metricTotal(s.totals, metric, currency),
  });
  const late = sides.find((s) => s.startsOn !== null);

  /** Keeps the year picked last and swaps the other one. */
  const choose = (year: string) => {
    if (!chosen.includes(year)) setPair([year, chosen[0]]);
  };

  return (
    <Screen title="Compare years" action={close}>
      {years.length > 2 ? (
        <ChipRow>
          {years.map((y) => (
            <Chip key={y} label={y} selected={chosen.includes(y)} onPress={() => choose(y)} />
          ))}
        </ChipRow>
      ) : null}
      <Card>
        <Segmented label="Show" options={METRIC_OPTIONS} value={metric} onChange={setMetric} />
        <PairedBarChart
          key={`${chosen.join()}-${metric}`}
          sides={[chartSide(sides[0]), chartSide(sides[1])]}
          labels={months.map((b) => b.label)}
          titles={months.map((b) => b.title.split(' ')[0])}
          caption={through ? `1 January to ${longDay(through)}, both years` : 'The whole year'}
          format={metricFormat(metric, currency)}
        />
      </Card>
      <Card style={{ gap: 0, paddingVertical: space.xs }}>
        <Row label="" values={[sides[0].year, sides[1].year]} heading />
        {ROWS.map((row, i) => (
          <Row key={row.label} label={row.label} values={[row.value(sides[0], currency), row.value(sides[1], currency)]} last={i === ROWS.length - 1} />
        ))}
      </Card>
      <Text variant="small" tone="textMuted">
        {through ? `${yearOf(through)} isn't over, so both years are counted up to ${longDay(through)}. ` : ''}
        {late?.startsOn
          ? `Your log starts on ${dayLabel(late.startsOn, today)}, so ${late.year} covers ${plural(late.days, 'day')}. The weekly average takes that into account.`
          : ''}
      </Text>
    </Screen>
  );
}

function Row({ label, values, heading, last }: { label: string; values: [string, string]; heading?: boolean; last?: boolean }) {
  const theme = useTheme();
  return (
    <View
      accessible={!heading}
      style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.line }]}>
      <Text variant="label" tone="textMuted" style={{ flex: 1 }}>
        {label}
      </Text>
      {values.map((value, i) => (
        <Text key={i} variant={heading ? 'heading' : 'strong'} style={styles.value}>
          {value}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', gap: space.md, paddingVertical: space.md },
  value: { flex: 1.1, textAlign: 'right' },
});

import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EntryRow } from '@/components/drinks/EntryRow';
import { Calendar } from '@/components/forms/Calendar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenTitle, TAB_BAR_SPACE } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { dayLabel, monthLabel, monthOf } from '@/domain/dates';
import { formatMg, formatMoneyTotal, plural } from '@/domain/format';
import { inCurrency, totals } from '@/domain/stats';
import type { DrinkEntry } from '@/domain/types';
import { activeFilterCount, applyFilter, groupByDay, NO_FILTER } from '@/features/history/filter';
import { FilterSheet } from '@/features/history/FilterSheet';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { gutter, maxContentWidth, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const openEntry = (entry: DrinkEntry) => router.push({ pathname: '/entry/[id]', params: { id: entry.id } });

export default function History() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { entries, preferences: { currency } } = useAppData();
  const [month, setMonth] = useState(() => monthOf(today));
  const [day, setDay] = useState<string | null>(null);
  const [filter, setFilter] = useState(NO_FILTER);
  const [filtering, setFiltering] = useState(false);

  const byMonth = filter.period.kind === 'month';
  const matching = useMemo(() => applyFilter(entries, filter, month), [entries, filter, month]);
  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of matching) map.set(e.localDate, (map.get(e.localDate) ?? 0) + 1);
    return map;
  }, [matching]);
  const pickedDay = byMonth ? day : null;
  const shown = useMemo(() => (pickedDay ? matching.filter((e) => e.localDate === pickedDay) : matching), [matching, pickedDay]);
  const sections = useMemo(() => groupByDay(shown), [shown]);
  const sum = totals(inCurrency(shown, currency));
  const filters = activeFilterCount(filter);

  const periodLabel = (() => {
    const { period } = filter;
    if (pickedDay) return dayLabel(pickedDay, today);
    switch (period.kind) {
      case 'month': return monthLabel(month);
      case 'year': return period.year;
      case 'all': return 'All time';
      case 'range': return `${dayLabel(period.from, today)} to ${dayLabel(period.to, today)}`;
    }
  })();

  return (
    <>
      <SectionList
        sections={sections}
        keyExtractor={(e) => e.id}
        stickySectionHeadersEnabled={false}
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
        ListHeaderComponent={
          <View style={{ gap: space.xl }}>
            <ScreenTitle
              title="History"
              action={
                <Button label={filters ? `Filter (${filters})` : 'Filter'} kind="secondary" icon="options-outline" onPress={() => setFiltering(true)} style={{ minHeight: 44, paddingHorizontal: space.lg }} />
              }
            />
            {byMonth ? (
              <Card style={{ paddingHorizontal: space.md }}>
                <Calendar
                  month={month}
                  onMonthChange={(m) => {
                    setMonth(m);
                    setDay(null);
                  }}
                  today={today}
                  counts={counts}
                  selected={day ? { from: day, to: day } : null}
                  onSelect={(d) => setDay(d === day ? null : d)}
                />
              </Card>
            ) : null}
            <View style={styles.summary}>
              <View style={{ flex: 1 }}>
                <Text variant="heading">{periodLabel}</Text>
                <Text variant="small" tone="textMuted">
                  {plural(sum.drinks, 'drink')}, {formatMg(sum.caffeineMg)}, {formatMoneyTotal(sum.spend, currency)}
                </Text>
              </View>
              {pickedDay ? <Chip label="Whole month" selected={false} onPress={() => setDay(null)} /> : null}
            </View>
          </View>
        }
        renderSectionHeader={({ section }) =>
          pickedDay ? null : (
            <Text variant="label" tone="textMuted" accessibilityRole="header" style={styles.dayHeader}>
              {dayLabel(section.date, today)}
            </Text>
          )
        }
        renderItem={({ item }) => <EntryRow entry={item} currency={currency} onPress={openEntry} />}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        ListEmptyComponent={
          entries.length > 0 && filters > 0 ? (
            <EmptyState title="Nothing matches" message="No drinks fit these filters." action={{ label: 'Clear filters', onPress: () => setFilter(NO_FILTER) }} />
          ) : (
            <EmptyState
              title={pickedDay ? 'No drinks this day' : 'No drinks this month'}
              message="Forgot one? You can log it with any earlier date."
              action={{ label: 'Log a drink', onPress: () => router.push('/log') }}
            />
          )
        }
      />
      {filtering ? (
        <FilterSheet
          entries={entries}
          value={filter}
          month={month}
          today={today}
          onClose={() => setFiltering(false)}
          onApply={(next) => {
            setFilter(next);
            setDay(null);
            setFiltering(false);
          }}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, width: '100%', maxWidth: maxContentWidth + gutter * 2, alignSelf: 'center' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.sm },
  dayHeader: { paddingTop: space.lg, paddingBottom: space.sm },
});

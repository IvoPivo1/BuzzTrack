import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Calendar } from '@/components/forms/Calendar';
import { Chip } from '@/components/ui/Chip';
import { FilterFrame } from '@/components/ui/FilterFrame';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { dayLabel, monthOf, yearOf } from '@/domain/dates';
import { plural } from '@/domain/format';
import { rankBrands, rankProducts } from '@/domain/stats';
import type { DrinkEntry } from '@/domain/types';
import { space } from '@/theme/tokens';

import { applyFilter, NO_FILTER, type HistoryFilter } from './filter';

interface Props {
  entries: readonly DrinkEntry[];
  value: HistoryFilter;
  month: string;
  today: string;
  onApply: (filter: HistoryFilter) => void;
  onClose: () => void;
}

const MAX_PRODUCTS = 24;

/** Mounted only while open, so it always starts from the filter in use. */
export function FilterSheet({ entries, value, month, today, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(value);
  const [calendarMonth, setCalendarMonth] = useState(monthOf(today));
  /** First tap of a date range, waiting for the second. */
  const [rangeStart, setRangeStart] = useState<string | null>(null);

  const brands = rankBrands(entries);
  const products = rankProducts(draft.brand ? entries.filter((e) => e.product.brand === draft.brand) : entries).slice(0, MAX_PRODUCTS);
  const years = [...new Set(entries.map((e) => yearOf(e.localDate)))].sort().reverse();
  const matches = applyFilter(entries, draft, month).length;
  const { period } = draft;
  const range = period.kind === 'range' ? period : null;

  const pickDay = (day: string) => {
    const from = rangeStart !== null && rangeStart < day ? rangeStart : day;
    const to = rangeStart !== null && rangeStart > day ? rangeStart : day;
    setDraft({ ...draft, period: { kind: 'range', from, to } });
    setRangeStart(rangeStart === null ? day : null);
  };

  return (
    <FilterFrame
      title="Filter history"
      applyLabel={`Show ${plural(matches, 'drink')}`}
      onApply={() => onApply(draft)}
      onReset={() => onApply(NO_FILTER)}
      onClose={onClose}>
      <Section title="Period">
        <View style={styles.wrap}>
          <Chip label="Month by month" selected={period.kind === 'month'} onPress={() => setDraft({ ...draft, period: { kind: 'month' } })} />
          {years.map((year) => (
            <Chip
              key={year}
              label={year}
              selected={period.kind === 'year' && period.year === year}
              onPress={() => setDraft({ ...draft, period: { kind: 'year', year } })}
            />
          ))}
          <Chip label="All time" selected={period.kind === 'all'} onPress={() => setDraft({ ...draft, period: { kind: 'all' } })} />
          <Chip label="Pick dates" selected={range !== null} onPress={() => pickDay(today)} />
        </View>
        {range ? (
          <View style={{ gap: space.md }}>
            <Text tone="textMuted">
              {rangeStart !== null
                ? `${dayLabel(rangeStart, today)} to… tap the other end`
                : `${dayLabel(range.from, today)} to ${dayLabel(range.to, today)}. Tap a day to start over.`}
            </Text>
            <Calendar month={calendarMonth} onMonthChange={setCalendarMonth} today={today} selected={range} onSelect={pickDay} />
          </View>
        ) : null}
      </Section>
      <Section title="Brand">
        <View style={styles.wrap}>
          <Chip label="All" selected={draft.brand === null} onPress={() => setDraft({ ...draft, brand: null, product: null })} />
          {brands.map((b) => (
            <Chip key={b.key} label={b.label} selected={draft.brand === b.key} onPress={() => setDraft({ ...draft, brand: b.key, product: null })} />
          ))}
        </View>
      </Section>
      <Section title="Drink">
        <View style={styles.wrap}>
          <Chip label="All" selected={draft.product === null} onPress={() => setDraft({ ...draft, product: null })} />
          {products.map((p) => (
            <Chip
              key={p.key}
              label={draft.brand ? p.label : `${p.sample.brand} ${p.label}`}
              selected={draft.product === p.key}
              onPress={() => setDraft({ ...draft, product: p.key })}
            />
          ))}
        </View>
      </Section>
    </FilterFrame>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});

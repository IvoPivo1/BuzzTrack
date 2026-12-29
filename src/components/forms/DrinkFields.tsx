import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/ui/Icon';
import { addDays, dayLabel, monthOf } from '@/domain/dates';
import { CURRENCY_SYMBOL } from '@/domain/format';
import type { Currency } from '@/domain/types';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Calendar } from './Calendar';
import type { DrinkForm } from './useDrinkForm';

const SIZES = [250, 330, 355, 500];

/** Inputs shared by "log a drink" and "edit drink". */
export function DrinkFields({ form, today, currency }: { form: DrinkForm; today: string; currency: Currency }) {
  const theme = useTheme();
  const { values, errors } = form;
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [month, setMonth] = useState(monthOf(values.date));

  const pickDate = (date: string) => {
    form.setDate(date);
    setMonth(monthOf(date));
    setCalendarOpen(false);
  };

  return (
    <View style={{ gap: space.xl }}>
      <View style={{ gap: space.md }}>
        <Text variant="label">Can size</Text>
        <View style={styles.wrap}>
          {SIZES.map((ml) => (
            <Chip key={ml} label={`${ml} ml`} selected={values.volume === String(ml)} onPress={() => form.setVolume(String(ml))} />
          ))}
        </View>
        <View style={styles.pair}>
          <View style={styles.half}>
            <Field label="Volume" unit="ml" keyboardType="decimal-pad" value={values.volume} onChangeText={form.setVolume} error={errors.volume} />
          </View>
          <View style={styles.half}>
            <Field
              label="Caffeine"
              unit="mg"
              keyboardType="decimal-pad"
              value={values.caffeine}
              onChangeText={form.setCaffeine}
              error={errors.caffeine}
              hint={values.caffeine === '' ? "It's printed on the can" : undefined}
            />
          </View>
        </View>
      </View>

      <Field
        label="Price paid"
        unit={CURRENCY_SYMBOL[currency]}
        keyboardType="decimal-pad"
        value={values.price}
        onChangeText={form.setPrice}
        error={errors.price}
        hint={values.price === '' ? "Leave empty if you don't know. Use 0 if it was free." : undefined}
      />

      <View style={{ gap: space.md }}>
        <View style={styles.pair}>
          <View style={[styles.half, { gap: 6 }]}>
            <Text variant="label">Day</Text>
            <View style={styles.day}>
              <IconButton icon="chevron-back" label="Previous day" onPress={() => form.setDate(addDays(values.date, -1))} />
              <Tappable
                accessibilityLabel={`Day, ${dayLabel(values.date, today)}`}
                accessibilityHint="Opens a calendar"
                accessibilityState={{ expanded: calendarOpen }}
                onPress={() => {
                  setMonth(monthOf(values.date));
                  setCalendarOpen(!calendarOpen);
                }}
                style={styles.dayLabel}>
                <Text variant="strong" numberOfLines={1} adjustsFontSizeToFit>
                  {dayLabel(values.date, today)}
                </Text>
                <Icon name={calendarOpen ? 'chevron-up' : 'chevron-down'} size={16} color={theme.textMuted} />
              </Tappable>
              <IconButton
                icon="chevron-forward"
                label="Next day"
                disabled={values.date >= today}
                onPress={() => form.setDate(addDays(values.date, 1))}
              />
            </View>
          </View>
          <View style={{ width: 104 }}>
            <Field label="Time" keyboardType="numbers-and-punctuation" value={values.time} onChangeText={form.setTime} error={errors.time} maxLength={5} />
          </View>
        </View>
        {calendarOpen ? (
          <View style={{ backgroundColor: theme.surface, borderRadius: radius.card, padding: space.md }}>
            <Calendar month={month} onMonthChange={setMonth} today={today} selected={{ from: values.date, to: values.date }} onSelect={pickDate} />
          </View>
        ) : null}
      </View>

      <Field label="Note" placeholder="Where, why or how it tasted" value={values.note} onChangeText={form.setNote} multiline maxLength={280} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  pair: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, minWidth: 0 },
  day: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  dayLabel: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 44 },
});

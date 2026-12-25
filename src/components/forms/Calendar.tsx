import { StyleSheet, View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { addMonths, dayLabel, daysInMonth, monthLabel, monthOf, WEEKDAYS, weekdayIndex } from '@/domain/dates';
import { plural } from '@/domain/format';
import { useTheme } from '@/theme/useTheme';

interface Props {
  month: string;
  onMonthChange: (month: string) => void;
  today: string;
  /** Highlights one day, or every day from `from` to `to`. */
  selected: { from: string; to: string } | null;
  onSelect: (day: string) => void;
  /** Drinks per day. Leaves the marks out when missing. */
  counts?: ReadonlyMap<string, number>;
}

/** Month grid. The same component browses History and picks dates in forms. */
export function Calendar({ month, onMonthChange, today, selected, onSelect, counts }: Props) {
  const theme = useTheme();
  const blanks = weekdayIndex(`${month}-01`);
  const days = Array.from({ length: daysInMonth(month) }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
  const cells: (string | null)[] = [...Array<null>(blanks).fill(null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));

  return (
    <View style={{ gap: 6 }}>
      <View style={styles.header}>
        <IconButton icon="chevron-back" label="Previous month" onPress={() => onMonthChange(addMonths(month, -1))} />
        <Text variant="heading" accessibilityLiveRegion="polite">
          {monthLabel(month)}
        </Text>
        <IconButton
          icon="chevron-forward"
          label="Next month"
          disabled={month >= monthOf(today)}
          onPress={() => onMonthChange(addMonths(month, 1))}
        />
      </View>
      <View style={styles.week} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {WEEKDAYS.map((d) => (
          <Text key={d} variant="small" tone="textMuted" maxFontSizeMultiplier={1.1} style={styles.weekday}>
            {d.slice(0, 2)}
          </Text>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) => {
            if (day === null) return <View key={i} style={styles.cell} />;
            const count = counts?.get(day) ?? 0;
            const picked = selected !== null && day >= selected.from && day <= selected.to;
            const future = day > today;
            return (
              <View key={day} style={styles.cell}>
                <Tappable
                  hitSlop={0}
                  disabled={future}
                  onPress={() => onSelect(day)}
                  accessibilityState={{ selected: picked, disabled: future }}
                  accessibilityLabel={`${dayLabel(day, today)}${counts ? `, ${plural(count, 'drink')}` : ''}`}
                  style={[
                    styles.day,
                    picked && { backgroundColor: theme.text },
                    !picked && day === today && { borderColor: theme.textMuted },
                  ]}>
                  <Text variant="label" maxFontSizeMultiplier={1.2} color={picked ? theme.background : theme.text}>
                    {Number(day.slice(8))}
                  </Text>
                  <View style={styles.marks}>
                    {Array.from({ length: Math.min(count, 4) }, (_, n) => (
                      <View key={n} style={[styles.mark, { backgroundColor: picked ? theme.background : theme.mark }]} />
                    ))}
                  </View>
                </Tappable>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, alignItems: 'center' },
  day: {
    width: 44, height: 46, borderRadius: 14, borderWidth: 1.5, borderColor: 'transparent',
    alignItems: 'center', justifyContent: 'center', gap: 3,
  },
  marks: { flexDirection: 'row', gap: 3, height: 8 },
  // Tiny upright cans, one per drink.
  mark: { width: 4, height: 8, borderRadius: 1.5 },
});

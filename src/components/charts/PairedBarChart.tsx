import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useTheme } from '@/theme/useTheme';

import { BarFrame } from './BarFrame';

interface Side {
  name: string;
  values: readonly number[];
  /** Read out when no pair is picked. */
  total: string;
}

interface Props {
  sides: readonly [Side, Side];
  labels: readonly string[];
  /** Full names of the columns. */
  titles: readonly string[];
  /** Says what the totals cover. */
  caption: string;
  format: (value: number) => string;
  height?: number;
}

/** Two sets of bars side by side. The legend doubles as the read-out for the picked pair. */
export function PairedBarChart({ sides, labels, titles, caption, format, height = 176 }: Props) {
  const theme = useTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const colors = [
    { color: theme.markAlt, quietColor: theme.markAltQuiet },
    { color: theme.mark, quietColor: theme.markQuiet },
  ] as const;
  return (
    <View style={{ gap: 12 }}>
      <View accessible accessibilityLiveRegion="polite" style={{ gap: 4 }}>
        <View style={styles.legend}>
          {sides.map((side, i) => (
            <View key={side.name} style={{ flex: 1 }}>
              <View style={styles.name}>
                <View style={[styles.swatch, { backgroundColor: colors[i].color }]} />
                <Text variant="label" tone="textMuted">
                  {side.name}
                </Text>
              </View>
              <Text variant="title" numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 20, lineHeight: 28 }}>
                {picked === null ? side.total : format(side.values[picked])}
              </Text>
            </View>
          ))}
        </View>
        <Text variant="label" tone="textMuted">
          {picked === null ? caption : titles[picked]}
        </Text>
      </View>
      <BarFrame
        series={sides.map((side, i) => ({ values: side.values, ...colors[i] }))}
        labels={labels}
        spoken={(i) => `${titles[i]}. ${sides.map((s) => `${s.name}, ${format(s.values[i])}`).join('. ')}`}
        formatMax={format}
        height={height}
        selected={picked}
        onSelect={setPicked}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', gap: 16 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 12, height: 12, borderRadius: 4 },
});

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import type { Bucket } from '@/domain/stats';
import { haptics } from '@/theme/haptics';
import { useTheme } from '@/theme/useTheme';

import { LazyBarPlot } from './LazyBarPlot';
import { niceMax } from './niceMax';

interface Props {
  buckets: readonly Bucket[];
  format: (value: number) => string;
  /** Shown above the bars when no bar is picked. */
  summary: { value: string; label: string };
  height?: number;
}

/** Bar chart with a read-out line. Tap a bar to read it, tap again to let go. */
export function BarChart({ buckets, format, summary, height = 148 }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const index = buckets.findIndex((b) => b.key === selectedKey);
  const selected = index >= 0 ? index : null;
  const bars = buckets.map((b) => b.value);
  const max = niceMax(Math.max(0, ...bars));
  const readout = selected === null ? summary : { value: format(bars[selected]), label: buckets[selected].title };

  return (
    <View style={{ gap: 12 }}>
      <View accessible accessibilityLiveRegion="polite">
        <Text variant="figure">{readout.value}</Text>
        <Text variant="label" tone="textMuted">
          {readout.label}
        </Text>
      </View>
      <View style={{ height }} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
        <View style={[styles.grid, { top: 0, borderColor: theme.line }]} />
        <View style={[styles.grid, { top: height / 2, borderColor: theme.line }]} />
        <View style={[styles.grid, { top: height - 1, borderColor: theme.textMuted }]} />
        {width > 0 ? (
          <LazyBarPlot bars={bars} max={max} width={width} height={height} color={theme.mark} quietColor={theme.markQuiet} selected={selected} />
        ) : null}
        <Text variant="small" tone="textMuted" maxFontSizeMultiplier={1.2} style={[styles.max, { backgroundColor: theme.surface }]}>
          {format(max)}
        </Text>
        <View style={[StyleSheet.absoluteFill, styles.row]}>
          {buckets.map((b, i) => (
            <Pressable
              key={b.key}
              accessibilityRole="button"
              accessibilityLabel={`${b.title}, ${format(b.value)}`}
              accessibilityState={{ selected: i === selected }}
              onPress={() => {
                haptics.tap();
                setSelectedKey(i === selected ? null : b.key);
              }}
              style={styles.column}
            />
          ))}
        </View>
      </View>
      <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {buckets.map((b, i) => (
          <View key={b.key} style={styles.column}>
            <Text
              variant="small"
              maxFontSizeMultiplier={1.1}
              numberOfLines={1}
              tone={i === selected ? 'text' : 'textMuted'}
              style={styles.axis}>
              {b.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  column: { flex: 1, alignItems: 'center' },
  // Wider than a narrow column, so "15" is not cut off in a 31-day month.
  axis: { fontSize: 12, minWidth: 30, textAlign: 'center' },
  grid: { position: 'absolute', left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth },
  max: { position: 'absolute', right: 0, top: -9, paddingLeft: 6, fontSize: 12 },
});

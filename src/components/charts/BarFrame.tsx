import { useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

import { Text } from '@/components/ui/Text';
import { haptics } from '@/theme/haptics';
import { useTheme } from '@/theme/useTheme';

import { LazyBarPlot } from './LazyBarPlot';
import { niceMax } from './niceMax';
import type { BarSeries } from './types';

interface Props {
  series: readonly BarSeries[];
  /** Short text under each column. May be empty. */
  labels: readonly string[];
  /** What a screen reader says for a column. */
  spoken: (index: number) => string;
  formatMax: (value: number) => string;
  height: number;
  selected: number | null;
  onSelect: (index: number | null) => void;
}

/** Further than this and the finger is scrubbing, not tapping. */
const SCRUB = 8;

/**
 * Grid, bars, axis labels and touch, shared by the bar charts. The whole plot is one touch area:
 * tap or slide to the bar you want, which also works when bars are thinner than a finger.
 */
export function BarFrame({ series, labels, spoken, formatMax, height, selected, onSelect }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const start = useRef({ x: 0, picked: null as number | null, scrubbed: false });
  const count = labels.length;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));

  const indexAt = (x: number) => Math.min(count - 1, Math.max(0, Math.floor((x / width) * count)));
  const pick = (index: number | null) => {
    if (index === selected) return;
    haptics.tap();
    onSelect(index);
  };
  const step = (by: number) => pick(selected === null ? (by > 0 ? 0 : count - 1) : Math.min(count - 1, Math.max(0, selected + by)));

  return (
    <View style={{ gap: 12 }}>
      <View style={{ height }} onLayout={(e) => setWidth(Math.floor(e.nativeEvent.layout.width))}>
        <View style={[styles.grid, { top: 0, borderColor: theme.line }]} />
        <View style={[styles.grid, { top: height / 2, borderColor: theme.line }]} />
        <View style={[styles.grid, { top: height - 1, borderColor: theme.textMuted }]} />
        {width > 0 ? <LazyBarPlot series={series} max={max} width={width} height={height} selected={selected} /> : null}
        <Text variant="small" tone="textMuted" maxFontSizeMultiplier={1.2} style={[styles.max, { backgroundColor: theme.surface }]}>
          {formatMax(max)}
        </Text>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Chart"
          accessibilityHint="Swipe up or down to go through the bars"
          accessibilityValue={{ text: selected === null ? `${count} bars` : spoken(selected) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          style={StyleSheet.absoluteFill}
          onStartShouldSetResponder={() => true}
          onResponderGrant={(e: GestureResponderEvent) => {
            start.current = { x: e.nativeEvent.pageX, picked: selected, scrubbed: false };
          }}
          onResponderMove={(e: GestureResponderEvent) => {
            if (Math.abs(e.nativeEvent.pageX - start.current.x) > SCRUB) start.current.scrubbed = true;
            if (start.current.scrubbed && width > 0) pick(indexAt(e.nativeEvent.locationX));
          }}
          onResponderRelease={(e: GestureResponderEvent) => {
            if (start.current.scrubbed || width === 0) return;
            const index = indexAt(e.nativeEvent.locationX);
            // A second tap on the same bar lets go of it.
            pick(index === start.current.picked ? null : index);
          }}
        />
      </View>
      <View style={styles.row} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {labels.map((label, i) => (
          <View key={i} style={styles.column}>
            {label ? (
              <Text
                variant="small"
                maxFontSizeMultiplier={1.1}
                numberOfLines={1}
                tone={i === selected ? 'text' : 'textMuted'}
                style={[styles.axis, count > 7 && styles.wide]}>
                {label}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', minHeight: 18 },
  column: { flex: 1, alignItems: 'center' },
  axis: { fontSize: 12, textAlign: 'center' },
  // Wider than a narrow column, so "15" is not cut off in a 31-day month.
  wide: { minWidth: 34 },
  grid: { position: 'absolute', left: 0, right: 0, borderTopWidth: StyleSheet.hairlineWidth },
  max: { position: 'absolute', right: 0, top: -9, paddingLeft: 6, fontSize: 12 },
});

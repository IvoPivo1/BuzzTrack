import { useState } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';
import type { Bucket } from '@/domain/stats';
import { useTheme } from '@/theme/useTheme';

import { BarFrame } from './BarFrame';

interface Props {
  buckets: readonly Bucket[];
  format: (value: number) => string;
  /** Shown above the bars when no bar is picked. */
  summary: { value: string; label: string };
  height?: number;
}

/** Bar chart with a read-out line. Tap a bar to read it, tap again to let go, or slide along the bars. */
export function BarChart({ buckets, format, summary, height = 148 }: Props) {
  const theme = useTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const bucket = picked === null ? undefined : buckets[picked];
  const readout = bucket ? { value: format(bucket.value), label: bucket.title } : summary;
  return (
    <View style={{ gap: 12 }}>
      <View accessible accessibilityLiveRegion="polite">
        <Text variant="figure">{readout.value}</Text>
        <Text variant="label" tone="textMuted">
          {readout.label}
        </Text>
      </View>
      <BarFrame
        series={[{ values: buckets.map((b) => b.value), color: theme.mark, quietColor: theme.markQuiet }]}
        labels={buckets.map((b) => b.label)}
        spoken={(i) => `${buckets[i].title}, ${format(buckets[i].value)}`}
        formatMax={format}
        height={height}
        selected={bucket ? picked : null}
        onSelect={setPicked}
      />
    </View>
  );
}

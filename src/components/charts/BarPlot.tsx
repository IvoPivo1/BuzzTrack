import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Bar, CartesianChart } from 'victory-native';

import type { BarPlotProps } from './types';

/** Fraction of each column left empty around its bars. */
const GAP = 0.34;
const MAX_BAR = 34;
/** Empty pixels between two bars that belong together. */
const PAIR_GAP = 2;

/** The drawn bars. Labels, selection and accessibility live in BarFrame. */
export default function BarPlot({ series, max, height, width, selected }: BarPlotProps) {
  const still = useReducedMotion();
  const count = series[0].values.length;
  const column = width / count;
  const barWidth = Math.max(1, Math.min(MAX_BAR, (column * (1 - GAP) - PAIR_GAP * (series.length - 1)) / series.length));
  const step = (barWidth + PAIR_GAP) / column;
  const corner = Math.min(series.length > 1 ? 4 : 7, barWidth / 2);
  const bars = series[0].values.flatMap((_, column) =>
    series.map((s, i) => ({
      column,
      x: column + (i - (series.length - 1) / 2) * step,
      value: s.values[column],
      color: selected === null || selected === column ? s.color : s.quietColor,
    })),
  );
  return (
    <View style={{ height, width }}>
      <CartesianChart
        data={bars.map(({ x, value }) => ({ x, value }))}
        xKey="x"
        yKeys={['value']}
        // Half a column of room on each side puts bar i exactly above label i.
        domain={{ x: [-0.5, count - 0.5], y: [0, max] }}
        padding={0}
        // The grid is drawn by BarFrame, in theme colours.
        xAxis={{ lineWidth: 0 }}
        yAxis={[{ lineWidth: 0 }]}
        frame={{ lineWidth: 0 }}>
        {({ points, chartBounds }) =>
          points.value.map((point, i) =>
            bars[i] && bars[i].value > 0 ? (
              <Bar
                key={point.xValue}
                points={[point]}
                chartBounds={chartBounds}
                barWidth={barWidth}
                color={bars[i].color}
                roundedCorners={{ topLeft: corner, topRight: corner }}
                animate={still ? undefined : { type: 'timing', duration: 350 }}
              />
            ) : null,
          )
        }
      </CartesianChart>
    </View>
  );
}

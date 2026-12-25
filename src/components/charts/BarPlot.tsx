import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Bar, CartesianChart } from 'victory-native';

import type { BarPlotProps } from './types';

/** Fraction of each column left empty around its bar. */
const GAP = 0.34;
const MAX_BAR = 34;

/** The drawn bars. Labels, selection and accessibility live in BarChart. */
export default function BarPlot({ bars, max, height, width, color, quietColor, selected }: BarPlotProps) {
  const still = useReducedMotion();
  const data = bars.map((value, x) => ({ x, value }));
  const barWidth = Math.min(MAX_BAR, (width / bars.length) * (1 - GAP));
  const corner = Math.min(7, barWidth / 2);
  return (
    <View style={{ height, width }}>
      <CartesianChart
        data={data}
        xKey="x"
        yKeys={['value']}
        // Half a column of room on each side puts bar i exactly above label i.
        domain={{ x: [-0.5, bars.length - 0.5], y: [0, max] }}
        padding={0}
        // The grid is drawn by BarChart, in theme colours.
        xAxis={{ lineWidth: 0 }}
        yAxis={[{ lineWidth: 0 }]}
        frame={{ lineWidth: 0 }}>
        {({ points, chartBounds }) =>
          points.value.map((point, i) =>
            bars[i] > 0 ? (
              <Bar
                key={point.xValue}
                points={[point]}
                chartBounds={chartBounds}
                barWidth={barWidth}
                color={selected === null || selected === i ? color : quietColor}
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

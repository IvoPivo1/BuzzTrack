import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { MONTHS, WEEKDAYS, weekdayIndex } from '@/domain/dates';
import type { DayDot } from '@/domain/wrapped';
import { fonts } from '@/theme/tokens';

import { Drop } from './motion';
import { vesselFor } from './text';

const LETTERS = 18;

/** The whole year on one page: a row for every month, a dot for every day. */
export function DayDots({ dots, width, height, ink }: { dots: readonly DayDot[]; width: number; height: number; ink: string }) {
  const months = MONTHS.map((_, m) => dots.filter((d) => Number(d.date.slice(5, 7)) === m + 1)).filter((m) => m.length > 0);
  const cell = Math.min((width - LETTERS) / 31, height / 12);
  const row = Math.min(height / 12, cell * 3.8);
  const max = Math.max(1, ...dots.map((d) => d.caffeineMg ?? 0));
  // Days in neighbouring columns may touch, never cover each other.
  const largest = Math.min(cell, row) / 2;
  const smallest = Math.min(1.4, largest / 2);
  return (
    <View>
      {months.map((days, m) => (
        <Drop key={m} delay={m * 60} from={-10} style={{ height: row }}>
          <Svg width={width} height={row} accessible={false}>
            <SvgText x={0} y={row / 2 + 4} fontSize={12} fontFamily={fonts.medium} fill={ink}>
              {MONTHS[m][0]}
            </SvgText>
            {days.map((d, i) => (
              <Circle
                key={d.date}
                cx={LETTERS + cell * (i + 0.5)}
                cy={row / 2}
                // Area, not radius, follows the caffeine.
                r={d.caffeineMg === null ? smallest : Math.max(smallest * 1.4, Math.sqrt(d.caffeineMg / max) * largest)}
                fill={ink}
                opacity={d.caffeineMg === null ? 0.3 : 1}
              />
            ))}
          </Svg>
        </Drop>
      ))}
    </View>
  );
}

/** A month as a calendar, Monday first, a dot for every day. */
export function MonthDots({ dots, width, height, ink }: { dots: readonly DayDot[]; width: number; height: number; ink: string }) {
  const before = weekdayIndex(dots[0].date);
  const weeks = Math.ceil((before + dots.length) / 7);
  const cell = Math.min(width / 7, (height - LETTERS) / 6);
  const max = Math.max(1, ...dots.map((d) => d.caffeineMg ?? 0));
  return (
    <View>
      <View style={{ flexDirection: 'row', height: LETTERS }}>
        {WEEKDAYS.map((day) => (
          <Text key={day} variant="label" color={ink} maxFontSizeMultiplier={1} style={{ width: cell, textAlign: 'center', fontSize: 12, lineHeight: 16 }}>
            {day[0]}
          </Text>
        ))}
      </View>
      {Array.from({ length: weeks }, (_, week) => (
        <Drop key={week} delay={week * 90} from={-10} style={{ height: cell }}>
          <Svg width={cell * 7} height={cell} accessible={false}>
            {Array.from({ length: 7 }, (_, day) => {
              const dot = dots[week * 7 + day - before];
              if (!dot) return null;
              const none = dot.caffeineMg === null;
              const r = none ? 3 : Math.max(5, Math.sqrt((dot.caffeineMg ?? 0) / max) * (cell / 2 - 2));
              return <Circle key={day} cx={cell * (day + 0.5)} cy={cell / 2} r={r} fill={ink} opacity={none ? 0.3 : 1} />;
            })}
          </Svg>
        </Drop>
      ))}
    </View>
  );
}

/** Drawn in a 100 × 100 box. `top` and `bottom` are where liquid can be. */
const SHAPES = {
  bottle: { d: 'M38 2H62V22C62 30 76 34 76 48V92Q76 98 70 98H30Q24 98 24 92V48C24 34 38 30 38 22Z', top: 26, bottom: 98, ratio: 0.62 },
  bucket: { d: 'M8 12H92L80 94Q79 98 75 98H25Q21 98 20 94Z', top: 16, bottom: 98, ratio: 1 },
  tub: { d: 'M2 34H98V52C98 74 88 86 72 86H28C12 86 2 74 2 52Z', top: 38, bottom: 86, ratio: 1 },
} as const;
const MAX_VESSELS = 12;

/** The volume in bottles, buckets or bathtubs, the last one filled as far as it goes. */
export function Vessels({ ml, width, height, ink, liquid }: { ml: number; width: number; height: number; ink: string; liquid: string }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const { kind, count } = vesselFor(ml);
  const shape = SHAPES[kind];
  const total = Math.min(MAX_VESSELS, Math.ceil(count));
  let columns = 1;
  let size = 0;
  for (let c = 1; c <= total; c++) {
    const s = Math.min(width / (c * shape.ratio), height / Math.ceil(total / c), 220);
    if (s > size) [columns, size] = [c, s];
  }
  const inset = (100 - 100 * shape.ratio) / 2;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: columns * size * shape.ratio + 1 }}>
      {Array.from({ length: total }, (_, i) => {
        const level = shape.bottom - (shape.bottom - shape.top) * Math.min(1, count - i);
        return (
          <Drop key={i} delay={i * 90}>
            <Svg width={size * shape.ratio} height={size} viewBox={`${inset} 0 ${100 * shape.ratio} 100`} accessible={false}>
              <Defs>
                <ClipPath id={`${id}${i}`}>
                  <Path d={shape.d} />
                </ClipPath>
              </Defs>
              <G clipPath={`url(#${id}${i})`}>
                <Rect x={0} y={0} width={100} height={100} fill="#FFFFFF" opacity={0.35} />
                <Rect x={0} y={level} width={100} height={100 - level} fill={liquid} />
              </G>
              <Path d={shape.d} fill="none" stroke={ink} strokeWidth={3.5} strokeLinejoin="round" />
            </Svg>
          </Drop>
        );
      })}
    </View>
  );
}

/** The torn end of a receipt. */
export function ZigZag({ width, color }: { width: number; color: string }) {
  const teeth = 18;
  const step = width / teeth;
  const d = Array.from({ length: teeth }, (_, i) => `L${step * (i + 0.5)} 10L${step * (i + 1)} 0`).join('');
  return (
    // Overlaps by a hair, so no line shows between paper and edge.
    <Svg width={width} height={10} style={{ marginTop: -0.5 }} accessible={false}>
      <Path d={`M0 0${d}Z`} fill={color} />
    </Svg>
  );
}

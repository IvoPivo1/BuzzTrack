import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { AchievementProgress } from '@/domain/achievements';
import { brand, fonts, onBrand } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const COLOURS: Record<string, string> = {
  'first-discovery': brand.lime,
  'brand-explorer': brand.blue,
  'monster-collector': '#7BD62B',
  'variety-hunter': brand.orange,
  'energy-expert': '#B79BFF',
  collector: '#FFD84D',
};

export const badgeColour = (id: string) => COLOURS[id] ?? brand.lime;

/** An achievement as the lid of a can, seen from above, with its goal stamped in. Grey until it is earned. */
export function Badge({ achievement: { id, goal, unlockedOn }, size }: { achievement: AchievementProgress; size: number }) {
  const theme = useTheme();
  const earned = unlockedOn !== null;
  const lid = earned ? badgeColour(id) : theme.sunken;
  const ink = earned ? onBrand : theme.textMuted;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Circle cx={50} cy={50} r={50} fill={earned ? '#D9DCE6' : theme.line} />
      <Circle cx={50} cy={50} r={43} fill={lid} />
      <Circle cx={50} cy={50} r={36.5} fill="none" stroke={ink} strokeOpacity={0.22} strokeWidth={2.5} />
      <G fill={ink}>
        {/* The mouth of the can, and the tab with its finger hole. */}
        <Path d="M36 27C36 18 64 18 64 27C64 33 58 36 50 36S36 33 36 27Z" opacity={0.3} />
        <Path fillRule="evenodd" d="M50 27C57 27 60 32 60 38V45C60 51 56 54 50 54S40 51 40 45V38C40 32 43 27 50 27ZM50 40C46.5 40 45 41.5 45 44S46.5 49 50 49S55 46.5 55 44S53.5 40 50 40Z" />
      </G>
      <Rect x={48.5} y={31} width={3} height={3} rx={1.5} fill={lid} />
      <SvgText x={50} y={77} fontSize={20} fontFamily={fonts.displayHeavy} textAnchor="middle" fill={ink}>
        {goal}
      </SvgText>
    </Svg>
  );
}

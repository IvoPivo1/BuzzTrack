import { Circle, G, Path, Rect } from 'react-native-svg';

import type { CanArt } from '@/domain/types';

const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

/** One pattern per brand line. All original shapes, none taken from real packaging. */
export function CanPatternArt({ art }: { art: CanArt }) {
  const c = art.accent;
  switch (art.pattern) {
    case 'peaks':
      return (
        <G fill={c}>
          <Path d="M0 216V176L18 146L31 168L52 128L70 162L84 142L100 170V216Z" />
          <Path d="M0 30L14 58L27 38L44 70L60 36L78 60L100 28V0H0Z" />
        </G>
      );
    case 'halves':
      return <Path d="M0 0H100V78H0ZM0 216V176L100 134V216Z" fill={c} />;
    case 'waves':
      return (
        <G stroke={c} strokeWidth={13} fill="none">
          <Path d="M-6 154C16 138 32 172 54 156S90 140 110 158" />
          <Path d="M-6 182C16 166 32 200 54 184S90 168 110 186" />
          <Path d="M-6 50C16 34 32 68 54 52S90 36 110 54" />
        </G>
      );
    case 'rings':
      return (
        <G stroke={c} fill="none" strokeWidth={10}>
          <Circle cx={84} cy={186} r={24} />
          <Circle cx={84} cy={186} r={46} />
          <Circle cx={10} cy={36} r={22} />
        </G>
      );
    case 'slashes':
      return (
        <G stroke={c} strokeWidth={15}>
          <Path d="M-10 214L70 134M26 226L112 140M-10 74L64 0M-10 34L30 -6" />
        </G>
      );
    case 'burst':
      return (
        <G>
          {RAYS.map((a) => (
            <Path key={a} d="M50 166L41 92H59Z" fill={c} transform={`rotate(${a} 50 166)`} />
          ))}
          <Circle cx={50} cy={166} r={15} fill={c} />
          <Rect x={0} y={40} width={100} height={18} fill={c} />
        </G>
      );
    case 'steps':
      return (
        <G fill={c}>
          <Rect x={0} y={146} width={26} height={70} />
          <Rect x={26} y={160} width={25} height={56} />
          <Rect x={51} y={174} width={25} height={42} />
          <Rect x={76} y={188} width={24} height={28} />
          <Rect x={0} y={34} width={100} height={12} />
        </G>
      );
    case 'dots':
      return (
        <G fill={c}>
          {[0, 1, 2, 3].flatMap((row) =>
            [0, 1, 2, 3, 4].map((col) => (
              <Circle key={`${row}${col}`} cx={col * 24 + (row % 2) * 12 - 2} cy={148 + row * 17} r={3 + row * 1.6} />
            )),
          )}
          <Circle cx={22} cy={46} r={5} />
          <Circle cx={50} cy={42} r={7} />
          <Circle cx={78} cy={46} r={5} />
        </G>
      );
  }
}

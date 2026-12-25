import { useEffect, useId } from 'react';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';

import { CAN_BODY, CAN_HEIGHT, CAN_WIDTH } from './canShape';

const AnimatedPath = Animated.createAnimatedComponent(Path);

const TOP = 28;
const BOTTOM = 212;

interface Props {
  /** 0 is empty, 1 is full. Anything above 1 is drawn as full. */
  level: number;
  height: number;
  liquid: string;
  shell: string;
  outline: string;
}

/** The caffeine gauge: a see-through can that fills towards the user's own reference level. */
export function FillCan({ level, height, liquid, shell, outline }: Props) {
  const clip = `fill${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const still = useReducedMotion();
  const target = Math.min(1, Math.max(0, level));
  const fill = useSharedValue(still ? target : 0);
  const slosh = useSharedValue(0);

  useEffect(() => {
    if (still) {
      fill.set(target);
      return;
    }
    // The surface rocks while it rises and is calm again once it arrives.
    slosh.set(1);
    slosh.set(withTiming(0, { duration: 2200, easing: Easing.out(Easing.quad) }));
    fill.set(withTiming(target, { duration: 1300, easing: Easing.out(Easing.cubic) }));
  }, [target, still, fill, slosh]);

  const surface = useAnimatedProps(() => {
    const y = BOTTOM - (BOTTOM - TOP) * fill.get();
    const swing = Math.sin(slosh.get() * 14) * 9 * slosh.get();
    const calm = fill.get() <= 0 ? 0 : 2.5;
    return {
      d: `M0 ${y + swing}C30 ${y - calm - swing} 70 ${y + calm + swing} 100 ${y - swing}V216H0Z`,
    };
  });

  return (
    <Svg
      width={(height * CAN_WIDTH) / CAN_HEIGHT}
      height={height}
      viewBox={`0 0 ${CAN_WIDTH} ${CAN_HEIGHT}`}
      accessible={false}>
      <Defs>
        <ClipPath id={clip}>
          <Path d={CAN_BODY} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clip})`}>
        <Rect width={100} height={216} fill={shell} />
        <AnimatedPath animatedProps={surface} fill={liquid} />
        <Rect x={12} y={34} width={8} height={160} rx={4} fill="#FFFFFF" opacity={0.35} />
        {[0.25, 0.5, 0.75].map((mark) => (
          <Rect key={mark} x={mark === 0.5 ? 74 : 82} y={BOTTOM - (BOTTOM - TOP) * mark - 1} width={26} height={2.5} fill={outline} />
        ))}
      </G>
      <Path d={CAN_BODY} fill="none" stroke={outline} strokeWidth={5} strokeLinejoin="round" />
      <Ellipse cx={50} cy={13} rx={33} ry={7} fill={shell} stroke={outline} strokeWidth={5} />
      <Rect x={39} y={10.5} width={22} height={5} rx={2.5} fill={outline} />
    </Svg>
  );
}

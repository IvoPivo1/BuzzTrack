import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { POUR, Shown } from './motion';

const WAVE = 34;

interface Props {
  width: number;
  height: number;
  color: string;
  /** `in` rises over what is below, `out` drains away, `still` is simply there. `wait` is drawn out of sight, ready to rise. */
  move: 'in' | 'out' | 'still' | 'wait';
  children: ReactNode;
}

/** One wave of width 1 repeated, drawn wide enough to drift sideways. */
function wavePath(width: number): string {
  const half = width / 2;
  let d = `M0 ${WAVE / 2}`;
  for (let i = 0; i < 5; i++) d += `Q${half * (i + 0.5)} ${i % 2 ? WAVE : 0} ${half * (i + 1)} ${WAVE / 2}`;
  return `${d}V${WAVE + 1}H0Z`;
}

/** The slide change: the next colour fills the screen like a drink fills a glass. */
export function Pour({ width, height, color, move, children }: Props) {
  const still = useReducedMotion();
  const level = useSharedValue(move === 'wait' || (move === 'in' && !still) ? 0 : 1);

  useEffect(() => {
    if (move === 'wait') level.set(0);
    else if (move === 'out') level.set(still ? 0 : withTiming(0, { duration: POUR, easing: Easing.inOut(Easing.cubic) }));
    else level.set(withTiming(1, { duration: still ? 0 : POUR, easing: Easing.inOut(Easing.cubic) }));
  }, [move, still, level]);

  const reach = height + WAVE;
  const window = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - level.get()) * reach }] }));
  const content = useAnimatedStyle(() => ({ transform: [{ translateY: -(1 - level.get()) * reach }] }));
  const wave = useAnimatedStyle(() => ({
    opacity: level.get() < 1 ? 1 : 0,
    transform: [{ translateY: (1 - level.get()) * reach }, { translateX: -level.get() * width }],
  }));

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      aria-hidden={move === 'wait'}
      importantForAccessibility={move === 'wait' ? 'no-hide-descendants' : 'auto'}>
      <Animated.View style={[{ position: 'absolute', top: -WAVE, left: 0 }, wave]}>
        <Svg width={width * 2.5} height={WAVE + 1}>
          <Path d={wavePath(width)} fill={color} />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: color }, window]}>
        <Animated.View style={[StyleSheet.absoluteFill, content]}>
          <Shown value={move !== 'wait'}>{children}</Shown>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

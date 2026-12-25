import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

interface Props {
  /** 0 to 1. */
  value: number;
  color: string;
  track: string;
  height?: number;
  /** Where the bar starts when it appears. By default it doesn't move until the value changes. */
  from?: number;
  delay?: number;
}

/** Decorative: always put the figures next to it as text. */
export function ProgressBar({ value, color, track, height = 12, from = value, delay = 0 }: Props) {
  const still = useReducedMotion();
  const target = Math.min(1, Math.max(0, value));
  const shown = useSharedValue(still ? target : from);

  useEffect(() => {
    if (still) shown.set(target);
    else shown.set(withDelay(delay, withTiming(target, { duration: 700, easing: Easing.out(Easing.cubic) })));
  }, [target, still, delay, shown]);

  const fill = useAnimatedStyle(() => ({ width: `${shown.get() * 100}%` }));
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ height, minWidth: target > 0 ? height : 0, borderRadius: height / 2, backgroundColor: color }, fill]} />
    </View>
  );
}

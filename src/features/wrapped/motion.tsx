import { useEffect, useState, type PropsWithChildren } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

/** How long the next colour takes to pour in. */
export const POUR = 650;
/** Figures start moving when their slide is mostly in view. */
export const AFTER_POUR = 380;

/** 0 to 1 once, after a delay. Already 1 when the person prefers less motion. */
export function useOnce(delay: number, duration = 600) {
  const still = useReducedMotion();
  const value = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) value.set(withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.cubic) })));
  }, [still, value, delay, duration]);
  return value;
}

/** Drops its content into place from above, like a can put on a shelf. */
export function Drop({ delay, from = -36, style, children }: PropsWithChildren<{ delay: number; from?: number; style?: StyleProp<ViewStyle> }>) {
  const value = useOnce(AFTER_POUR + delay, 420);
  const animated = useAnimatedStyle(() => ({ opacity: Math.min(1, value.get() * 2), transform: [{ translateY: (1 - value.get()) * from }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Grows from the bottom edge to its full height. */
export function Grow({ delay, height, style, children }: PropsWithChildren<{ delay: number; height: number; style?: StyleProp<ViewStyle> }>) {
  const value = useOnce(AFTER_POUR + delay, 520);
  const animated = useAnimatedStyle(() => ({ height: value.get() * height }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Counts up to a value once. */
export function useCountUp(target: number, duration = 1100): number {
  const still = useReducedMotion();
  const [share, setShare] = useState(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    let frame = 0;
    const start = Date.now() + AFTER_POUR;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - start) / duration));
      setShare(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still, duration]);
  return target * share;
}

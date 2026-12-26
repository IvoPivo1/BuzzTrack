import { createContext, use, useEffect, useState, type PropsWithChildren } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

/** How long the next colour takes to pour in. */
export const POUR = 650;
/** Figures start moving when their slide is mostly in view. */
export const AFTER_POUR = 380;
/** A new figure at most this often. Every one lays out the slide again. */
const COUNT_MS = 33;

/** False for a slide that is drawn ahead of time and still waits for its turn. Nothing in it moves yet. */
export const Shown = createContext(true);

/** 0 to 1 once, after a delay. Already 1 when the person prefers less motion. */
export function useOnce(delay: number, duration = 600) {
  const still = useReducedMotion();
  const shown = use(Shown);
  const value = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still && shown) value.set(withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.cubic) })));
  }, [still, shown, value, delay, duration]);
  return value;
}

/** Drops its content into place from above, like a can put on a shelf. */
export function Drop({ delay, from = -36, style, children }: PropsWithChildren<{ delay: number; from?: number; style?: StyleProp<ViewStyle> }>) {
  const value = useOnce(AFTER_POUR + delay, 420);
  const animated = useAnimatedStyle(() => ({ opacity: Math.min(1, value.get() * 2), transform: [{ translateY: (1 - value.get()) * from }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Rises from the bottom edge to its full height. It slides, because changing the height would lay out the slide on every frame. */
export function Grow({ delay, height, style, children }: PropsWithChildren<{ delay: number; height: number; style?: StyleProp<ViewStyle> }>) {
  const value = useOnce(AFTER_POUR + delay, 520);
  const animated = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - value.get()) * height }] }));
  return (
    <View style={{ width: '100%', height, overflow: 'hidden' }}>
      <Animated.View style={[{ width: '100%', height }, style, animated]}>{children}</Animated.View>
    </View>
  );
}

/** Counts up to a value once. */
export function useCountUp(target: number, duration = 1100): number {
  const still = useReducedMotion();
  const shown = use(Shown);
  const [share, setShare] = useState(still ? 1 : 0);
  useEffect(() => {
    if (still || !shown) return;
    let frame = 0;
    let last = 0;
    const start = Date.now() + AFTER_POUR;
    const tick = () => {
      const now = Date.now();
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      if (t === 1 || now - last >= COUNT_MS) {
        last = now;
        setShare(1 - (1 - t) ** 3);
      }
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [still, shown, duration]);
  return target * share;
}

import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface Props extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
}

/** Pressable that gives slightly under the finger. Base for every custom control. */
export function Tappable({ style, disabled, onPressIn, onPressOut, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const still = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: 1 - pressed.get() * 0.035 }] }));
  const move = (to: number) => {
    if (!still) pressed.set(withSpring(to, { damping: 18, stiffness: 420 }));
  };
  return (
    <AnimatedPressable
      accessibilityRole="button"
      hitSlop={6}
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        move(1);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        move(0);
        onPressOut?.(e);
      }}
      style={[style, animated, disabled ? { opacity: 0.45 } : null]}
    />
  );
}

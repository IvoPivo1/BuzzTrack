import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { CAN_BODY, CAN_HEIGHT, CAN_WIDTH } from '@/components/drinks/canShape';
import { brand } from '@/theme/tokens';

/** Outline to line the can up with. While `reading`, a band of light runs over it. */
export function ScanFrame({ height, reading }: { height: number; reading: boolean }) {
  const still = useReducedMotion();
  const width = (height * CAN_WIDTH) / CAN_HEIGHT;
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (!reading || still) return;
    sweep.set(0);
    sweep.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true));
    return () => cancelAnimation(sweep);
  }, [reading, still, sweep]);

  const band = useAnimatedStyle(() => ({ transform: [{ translateY: height * (0.08 + sweep.get() * 0.82) }] }));

  return (
    <View style={{ width, height }} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`-3 0 ${CAN_WIDTH + 6} ${CAN_HEIGHT}`} accessible={false}>
        <Path d={CAN_BODY} fill="none" stroke={brand.night} strokeOpacity={0.45} strokeWidth={5} />
        <Path d={CAN_BODY} fill="none" stroke={brand.lime} strokeWidth={2.5} strokeDasharray={reading ? undefined : '14 8'} strokeLinecap="round" />
      </Svg>
      {reading && !still ? <Animated.View style={[styles.band, band]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    position: 'absolute', top: 0, left: -10, right: -10, height: 4, borderRadius: 2, backgroundColor: brand.lime,
    shadowColor: brand.lime, shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 },
  },
});

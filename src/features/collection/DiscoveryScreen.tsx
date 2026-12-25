import { router } from 'expo-router';
import { useEffect } from 'react';
import { BackHandler, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing, FadeOut, interpolate, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence,
  withSpring, withTiming, type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Can, LockedCan } from '@/components/drinks/Can';
import { inkOn } from '@/components/drinks/canShape';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import type { Discovery } from '@/domain/discovery';
import { useAppData } from '@/state/AppData';
import { useDiscovery } from '@/state/Discovery';
import { haptics } from '@/theme/haptics';
import { brand, gutter, radius, space } from '@/theme/tokens';

import { Badge } from './Badge';

/** Lets the sheet that logged the drink slide away first. */
const START = 420;
const SHAKE = 90;
const OPEN = START + SHAKE * 7;

/** Fizz that rises once when the can opens. x and size are shares of the screen width. */
const BUBBLES = [
  [0.08, 0.05, 0], [0.18, 0.025, 180], [0.27, 0.07, 60], [0.36, 0.03, 260], [0.45, 0.045, 120], [0.55, 0.025, 20],
  [0.63, 0.06, 210], [0.72, 0.03, 90], [0.81, 0.05, 300], [0.9, 0.035, 40], [0.5, 0.08, 340], [0.95, 0.06, 160],
] as const;

/** A new drink: its outline shakes, bursts open in its own colour and takes its place in the album. */
export function DiscoveryScreen({ discovery }: { discovery: Discovery }) {
  const { product, discovered, catalogueSize, inCatalogue, unlocked, entryId } = discovery;
  const { deleteEntry } = useAppData();
  const { finish } = useDiscovery();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const still = useReducedMotion();
  const field = product.art.accent;
  const ink = inkOn(field);
  const roomy = height >= 640;
  const canHeight = Math.min(280, height * (!roomy ? 0.19 : unlocked.length > 0 ? 0.26 : 0.34));

  const shake = useSharedValue(0);
  const flood = useSharedValue(still ? 1 : 0);
  const pop = useSharedValue(still ? 1 : 0);
  const words = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (still) {
      haptics.success();
      return;
    }
    const step = (to: number) => withTiming(to, { duration: SHAKE });
    shake.set(withDelay(START, withSequence(step(-5), step(6), step(-8), step(9), step(-11), step(12), step(0))));
    flood.set(withDelay(OPEN, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })));
    pop.set(withDelay(OPEN, withSpring(1, { damping: 9, stiffness: 140 })));
    words.set(withDelay(OPEN + 220, withTiming(1, { duration: 320, easing: Easing.out(Easing.quad) })));
    const taps = [0, 2, 4].map((n) => setTimeout(haptics.tap, START + SHAKE * n));
    const burst = setTimeout(haptics.success, OPEN);
    return () => [...taps, burst].forEach(clearTimeout);
  }, [still, shake, flood, pop, words]);

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      finish();
      return true;
    });
    return () => back.remove();
  }, [finish]);

  const reach = Math.hypot(width, height) * 2;
  const floodStyle = useAnimatedStyle(() => ({ transform: [{ scale: flood.get() }] }));
  const outline = useAnimatedStyle(() => ({
    opacity: pop.get() > 0.05 ? 0 : 1,
    transform: [{ rotate: `${shake.get()}deg` }],
  }));
  const canStyle = useAnimatedStyle(() => ({
    opacity: pop.get() > 0.05 ? 1 : 0,
    transform: [{ scale: interpolate(pop.get(), [0, 1], [0.7, 1]) }, { rotate: `${interpolate(pop.get(), [0, 1], [-14, 4])}deg` }],
  }));
  const wordsStyle = useAnimatedStyle(() => ({ opacity: words.get(), transform: [{ translateY: (1 - words.get()) * 18 }] }));

  const seeAlbum = () => {
    finish();
    router.navigate({ pathname: '/collection', params: { view: unlocked.length > 0 ? 'progress' : 'album' } });
  };

  return (
    <Animated.View
      exiting={FadeOut.duration(180).reduceMotion(ReduceMotion.System)}
      accessibilityViewIsModal
      style={[StyleSheet.absoluteFill, { backgroundColor: brand.night, overflow: 'hidden' }]}>
      <Animated.View
        style={[
          { position: 'absolute', width: reach, height: reach, borderRadius: reach / 2, left: (width - reach) / 2, top: height * 0.35 - reach / 2, backgroundColor: field },
          floodStyle,
        ]}
      />
      {still ? null : BUBBLES.map(([x, size, delay]) => <Bubble key={x} x={x * width} size={size * width} delay={OPEN + delay} height={height} color={product.art.base} />)}
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1, justifyContent: 'center', alignItems: 'center', gap: roomy ? space.lg : space.sm,
          paddingTop: insets.top + (roomy ? space.xl : space.md), paddingBottom: space.lg, paddingHorizontal: gutter,
        }}>
        <Animated.View style={wordsStyle}>
          <Text variant="title" color={ink} accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.centre}>
            New discovery
          </Text>
        </Animated.View>
        <View style={{ height: canHeight + space.xl, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute' }, outline]}>
            <LockedCan height={canHeight} fill="#38384A" ink="#ABABC0" />
          </Animated.View>
          <Animated.View style={canStyle}>
            <Can product={product} height={canHeight} />
          </Animated.View>
        </View>
        <Animated.View style={[styles.words, { gap: roomy ? space.lg : space.md }, wordsStyle]}>
          <View>
            <Text variant="figure" color={ink} numberOfLines={2} adjustsFontSizeToFit style={styles.centre}>
              {product.name}
            </Text>
            <Text color={ink} style={styles.centre}>
              {product.brand}
              {product.flavour ? `, ${product.flavour.toLowerCase()}` : ''}
            </Text>
          </View>
          {inCatalogue ? (
            <View accessible style={{ gap: space.sm }}>
              <ProgressBar
                value={discovered / catalogueSize} from={(discovered - 1) / catalogueSize} delay={OPEN + 700}
                color={ink} track={ink === '#FFFFFF' ? 'rgba(255,255,255,0.28)' : 'rgba(21,21,31,0.2)'}
              />
              <Text variant="label" color={ink} style={styles.centre}>
                {discovered} of {catalogueSize} in your collection
              </Text>
            </View>
          ) : (
            <Text variant="label" color={ink} style={styles.centre}>
              An extra in your collection, outside the catalogue
            </Text>
          )}
          {unlocked.map((a) => (
            <View key={a.id} accessible style={styles.unlocked}>
              <Badge achievement={a} size={56} />
              <View style={{ flex: 1 }}>
                <Text variant="small" color="#ABABC0">
                  Achievement unlocked
                </Text>
                <Text variant="strong" color="#FFFFFF">
                  {a.title}
                </Text>
              </View>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
      <Animated.View style={[styles.actions, { paddingBottom: insets.bottom + space.lg }, wordsStyle]}>
        <Button label="Done" onPress={finish} colors={{ back: ink, front: ink === '#FFFFFF' ? brand.night : '#FFFFFF' }} />
        <View style={styles.links}>
          <Link label="See collection" color={ink} onPress={seeAlbum} />
          <Link
            label="Undo"
            color={ink}
            onPress={() => {
              deleteEntry(entryId);
              finish();
            }}
          />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

function Link({ label, color, onPress }: { label: string; color: string; onPress: () => void }) {
  return (
    <Tappable onPress={onPress} style={styles.link}>
      <Text variant="strong" color={color} style={{ textDecorationLine: 'underline' }}>
        {label}
      </Text>
    </Tappable>
  );
}

function Bubble({ x, size, delay, height, color }: { x: number; size: number; delay: number; height: number; color: string }) {
  const rise: SharedValue<number> = useSharedValue(0);
  useEffect(() => {
    rise.set(withDelay(delay, withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) })));
  }, [rise, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(rise.get(), [0, 0.05, 0.7, 1], [0, 0.35, 0.35, 0]),
    transform: [{ translateY: -rise.get() * height }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: 'absolute', left: x - size / 2, bottom: -size, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]}
    />
  );
}

const styles = StyleSheet.create({
  centre: { textAlign: 'center' },
  words: { width: '100%', maxWidth: 420 },
  unlocked: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: brand.night, borderRadius: radius.card, padding: space.md },
  actions: { width: '100%', maxWidth: 420 + gutter * 2, alignSelf: 'center', paddingHorizontal: gutter, gap: space.sm },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xxl },
  link: { minHeight: 44, justifyContent: 'center' },
});

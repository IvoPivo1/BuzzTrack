import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { APP_NAME } from '@/appName';
import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import type { Product } from '@/domain/types';
import { slidesOf, type Wrapped } from '@/domain/wrapped';
import { goBack } from '@/navigation';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';
import { brand, onBrand, space } from '@/theme/tokens';

import { POUR } from './motion';
import { Poster, POSTER_RATIO, type PosterView } from './Poster';
import { Pour } from './Pour';
import { canExport, savePoster, sharePoster } from './shareImage';
import { HEADER_SPACE, Slide } from './Slide';
import { spokenOf } from './text';
import { colorsOf } from './theme';

const SLIDE_MS = 7000;
/** A shorter touch is a tap, a longer one holds the slide. */
const HOLD_MS = 260;
/** When everything on a slide has landed, there is time to draw the next one. */
const SETTLED = 1800;
const SWIPE = 48;
/** Height of the buttons under the poster. */
const ACTIONS = 128;

interface Layer {
  key: number;
  index: number;
  move: 'in' | 'out' | 'still' | 'wait';
}

/** The slide being shown or on its way in: going back it is at the bottom, otherwise on top. */
const currentOf = (layers: readonly Layer[]) => layers.filter((l) => l.move !== 'out' && l.move !== 'wait').at(-1) ?? layers[0];

interface Props {
  wrapped: Wrapped;
  catalogue: readonly Product[];
  /** Whether this is a year with another one to hold it against. */
  comparable: boolean;
}

/**
 * The recap as a story: it moves on by itself, a tap goes on or back, holding stops the clock and
 * a swipe works too. It never moves by itself for people who use a screen reader or prefer less motion.
 */
export function WrappedPlayer({ wrapped, catalogue, comparable }: Props) {
  const slides = useMemo(() => slidesOf(wrapped), [wrapped]);
  const count = slides.length;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const still = useReducedMotion();
  const { showToast } = useToast();
  const [layers, setLayers] = useState<Layer[]>([{ key: 0, index: 0, move: 'still' }]);
  const [reader, setReader] = useState(false);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [busy, setBusy] = useState(false);
  const poster = useRef<PosterView>(null);
  const touch = useRef({ x: 0, y: 0, at: 0 });
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clock = useSharedValue(0);

  const current = currentOf(layers);
  const { index } = current;
  const id = slides[index];
  const last = index === slides.length - 1;
  // While the next colour is still rising, the header stands on the previous one.
  const under = current.move === 'in' && layers.length > 1 ? layers[0].index : index;
  const { ink } = colorsOf(slides[under], wrapped);
  const plays = !still && !reader;
  const runs = plays && !paused && !held && !last;

  const go = useCallback(
    (to: number) => {
      if (to < 0 || to >= count) return;
      setLayers((now) => {
        const from = currentOf(now);
        if (from.index === to) return now;
        const key = Math.max(...now.map((l) => l.key)) + 1;
        // Forward, the next slide pours in on top. Back, this one drains away and shows the last.
        return to > from.index
          ? [{ ...from, move: 'still' }, { ...(now.find((l) => l.move === 'wait' && l.index === to) ?? { key, index: to }), move: 'in' }]
          : [{ key, index: to, move: 'still' }, { ...from, move: 'out' }];
      });
    },
    [count],
  );
  const next = useCallback(() => go(index + 1), [go, index]);

  // Once the colour has risen or drained, the header belongs to the slide that is left.
  const moving = layers.some((l) => l.move === 'in' || l.move === 'out');
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => {
      setLayers((now) => now.filter((l) => l.move !== 'out').map((l) => (l.move === 'in' ? { ...l, move: 'still' } : l)));
    }, POUR + 60);
    return () => clearTimeout(timer);
  }, [layers, moving]);

  // Adding and removing a slide of a hundred cans takes longer than a frame, so both wait until nothing
  // moves: what is covered goes, and the next slide is drawn out of sight.
  useEffect(() => {
    if (moving) return;
    const timer = setTimeout(() => {
      setLayers((now) => {
        const top = currentOf(now);
        if (now.at(-1)?.move === 'wait' || (now.length === 1 && top.index === count - 1)) return now;
        const key = Math.max(...now.map((l) => l.key)) + 1;
        return top.index < count - 1 ? [top, { key, index: top.index + 1, move: 'wait' }] : [top];
      });
    }, SETTLED);
    return () => clearTimeout(timer);
  }, [layers, moving, count]);

  useEffect(() => {
    clock.set(0);
    if (index > 0) haptics.tap();
  }, [index, clock]);

  useEffect(() => {
    if (!runs) {
      cancelAnimation(clock);
      return;
    }
    const left = 1 - clock.get();
    clock.set(
      withTiming(1, { duration: SLIDE_MS * left, easing: Easing.linear }, (finished) => {
        if (finished) scheduleOnRN(next);
      }),
    );
    return () => cancelAnimation(clock);
  }, [runs, index, clock, next]);

  useEffect(() => {
    // A browser can't tell, and always answers yes.
    if (Platform.OS !== 'web') AccessibilityInfo.isScreenReaderEnabled().then(setReader, () => undefined);
    const listener = AccessibilityInfo.addEventListener('screenReaderChanged', setReader);
    const state = AppState.addEventListener('change', (s) => s !== 'active' && setPaused(true));
    return () => {
      listener.remove();
      state.remove();
      clearTimeout(holdTimer.current);
    };
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
      else if (e.key === 'Escape') goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index]);

  const release = (x: number, y: number) => {
    clearTimeout(holdTimer.current);
    setHeld(false);
    const dx = x - touch.current.x;
    const dy = y - touch.current.y;
    if (dy > SWIPE * 2 && dy > Math.abs(dx)) goBack();
    else if (Math.abs(dx) > SWIPE) go(index + (dx < 0 ? 1 : -1));
    else if (Date.now() - touch.current.at < HOLD_MS) go(index + (touch.current.x < width / 3 ? -1 : 1));
  };

  const exportPoster = async (how: 'share' | 'save') => {
    if (busy) return;
    setBusy(true);
    try {
      if (how === 'share') {
        if ((await sharePoster(poster, `My ${wrapped.name} in ${APP_NAME}`)) === 'unavailable') {
          showToast({ text: "This phone can't share pictures", detail: 'Save the image instead' });
        }
      } else if ((await savePoster(poster)) === 'saved') {
        haptics.success();
        showToast({ text: 'Saved to your photos' });
      } else {
        showToast({ text: `${APP_NAME} isn't allowed to add photos`, detail: "Allow it in the phone's settings, or use Share" });
      }
    } catch {
      showToast(
        how === 'share'
          ? { text: "The picture couldn't be shared", detail: 'Try again, or save the image instead' }
          : { text: "The picture couldn't be saved", detail: 'Check the free storage on this phone, or use Share' },
      );
    } finally {
      setBusy(false);
    }
  };

  const posterRoom = height - insets.top - HEADER_SPACE - insets.bottom - ACTIONS - space.lg * 2;
  const posterWidth = Math.floor(Math.min(width - space.xl * 2, posterRoom / POSTER_RATIO));

  return (
    <View style={{ flex: 1, backgroundColor: brand.night, overflow: 'hidden' }}>
      <StatusBar style={ink === onBrand ? 'dark' : 'light'} />
      {layers.map((layer) => {
        const slide = slides[layer.index];
        return (
          <Pour key={layer.key} width={width} height={height} color={colorsOf(slide, wrapped).field} move={layer.move}>
            {slide === 'summary' ? (
              <View style={{ alignItems: 'center', paddingTop: insets.top + HEADER_SPACE }}>
                <View style={{ borderRadius: 18, overflow: 'hidden' }}>
                  <Poster ref={poster} wrapped={wrapped} width={posterWidth} />
                </View>
              </View>
            ) : (
              <Slide id={slide} wrapped={wrapped} catalogue={catalogue} width={width} />
            )}
          </Pour>
        );
      })}

      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={spokenOf(id, wrapped)}
        accessibilityLiveRegion="polite"
        accessibilityValue={{ text: `Slide ${index + 1} of ${slides.length}` }}
        accessibilityActions={[{ name: 'increment', label: 'Next slide' }, { name: 'decrement', label: 'Previous slide' }]}
        onAccessibilityAction={(e) => go(index + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
        style={StyleSheet.absoluteFill}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => {
          touch.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, at: Date.now() };
          clearTimeout(holdTimer.current);
          holdTimer.current = setTimeout(() => setHeld(true), HOLD_MS);
        }}
        onResponderRelease={(e) => release(e.nativeEvent.pageX, e.nativeEvent.pageY)}
        onResponderTerminate={() => {
          clearTimeout(holdTimer.current);
          setHeld(false);
        }}
      />

      <View pointerEvents="box-none" style={[styles.header, { paddingTop: insets.top + space.sm }]}>
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {slides.map((s, i) => (
            <Segment key={s} ink={ink} clock={clock} state={i < index || (i === index && (last || !plays)) ? 'full' : i === index ? 'running' : 'empty'} />
          ))}
        </View>
        <View pointerEvents="box-none" style={styles.bar}>
          <Text variant="label" color={ink} style={{ flex: 1 }}>
            {wrapped.isSample ? `Sample ${wrapped.name}` : `${wrapped.name} Wrapped`}
          </Text>
          {plays && !last ? (
            <IconButton icon={paused ? 'play' : 'pause'} label={paused ? 'Play' : 'Pause'} background="transparent" color={ink} onPress={() => setPaused(!paused)} />
          ) : null}
          <IconButton icon="close" label="Close" background="transparent" color={ink} onPress={goBack} />
        </View>
      </View>

      {last ? (
        <View pointerEvents="box-none" style={[styles.actions, { bottom: insets.bottom + space.lg }]}>
          {canExport ? (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button label={busy ? 'One moment' : 'Share'} icon="share-outline" disabled={busy} onPress={() => exportPoster('share')} style={{ flex: 1 }} />
              <Button
                label="Save image" icon="download-outline" disabled={busy} onPress={() => exportPoster('save')}
                colors={{ back: brand.night, front: '#FFFFFF' }} style={{ flex: 1 }}
              />
            </View>
          ) : (
            <Text variant="small" color="#FFFFFF" style={{ textAlign: 'center' }}>
              Take a screenshot to keep or share this picture.
            </Text>
          )}
          <View style={styles.links}>
            <Link label="Play again" onPress={() => go(0)} />
            {comparable && !wrapped.isSample ? (
              <Link label="Compare years" onPress={() => router.push({ pathname: '/compare', params: { year: wrapped.year } })} />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tappable onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Text variant="strong" color="#FFFFFF" style={{ textDecorationLine: 'underline' }}>
        {label}
      </Text>
    </Tappable>
  );
}

function Segment({ state, ink, clock }: { state: 'full' | 'running' | 'empty'; ink: string; clock: SharedValue<number> }) {
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: state === 'full' ? 1 : state === 'running' ? clock.get() : 0 }] }));
  return (
    <View style={[styles.segment, { backgroundColor: ink === onBrand ? 'rgba(21,21,31,0.25)' : 'rgba(255,255,255,0.35)' }]}>
      <Animated.View style={[{ height: '100%', borderRadius: 2, backgroundColor: ink, transformOrigin: 'left' }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: space.md },
  bar: { flexDirection: 'row', alignItems: 'center', paddingLeft: space.md },
  segment: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  actions: { position: 'absolute', left: space.xl, right: space.xl, maxWidth: 420, alignSelf: 'center', gap: space.xs },
  links: { flexDirection: 'row', justifyContent: 'center', gap: space.xxl },
});

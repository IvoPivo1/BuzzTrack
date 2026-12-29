import type { ComponentRef, Ref } from 'react';
import { StyleSheet, View } from 'react-native';

import { APP_NAME } from '@/appName';
import { LogoMark } from '@/components/brand/Logo';
import { Can } from '@/components/drinks/Can';
import { Text } from '@/components/ui/Text';
import type { Wrapped } from '@/domain/wrapped';
import { brand, fonts, onBrand } from '@/theme/tokens';

import { factsOf } from './text';
import { displaySize } from './theme';

/** The shape of a phone story, 9 to 16. Everything on the poster is a share of its width. */
export const POSTER_RATIO = 16 / 9;

export type PosterView = ComponentRef<typeof View>;

/** The year or month on one picture. This exact view becomes the image that is shared. */
export function Poster({ wrapped: w, width, ref }: { wrapped: Wrapped; width: number; ref?: Ref<PosterView> }) {
  const u = width / 360;
  const cans = w.products.slice(0, 5).map((p) => p.sample);
  const facts = factsOf(w);
  // Four digits fill the width at 88. "September" needs less.
  const size = w.kind === 'year' ? 88 : displaySize(w.name, 308, 72).fontSize;
  const small = { fontFamily: fonts.medium, fontSize: 12.5 * u, lineHeight: 16 * u };
  return (
    <View
      ref={ref}
      // Android would otherwise leave the view out of the native tree, with nothing to capture.
      collapsable={false}
      style={{ width, height: width * POSTER_RATIO, backgroundColor: brand.lime, overflow: 'hidden' }}>
      <View style={{ paddingHorizontal: 26 * u, paddingTop: 30 * u }}>
        <Text maxFontSizeMultiplier={1} color={onBrand} style={{ fontFamily: fonts.display, fontSize: 19 * u, lineHeight: 25 * u }}>
          My {w.kind}{w.running ? ' so far' : ''} in cans
        </Text>
        <Text maxFontSizeMultiplier={1} color={onBrand} numberOfLines={1} style={[styles.name, { fontSize: size * u, lineHeight: 100 * u, letterSpacing: -size * 0.057 * u, marginLeft: -4 * u }]}>
          {w.name}
        </Text>
      </View>
      <View style={[styles.cans, { height: 176 * u, marginTop: 14 * u }]}>
        {cans.map((can, i) => (
          <View key={i} style={{ marginHorizontal: -3 * u, transform: [{ translateY: (i % 2 ? 10 : 0) * u }, { rotate: `${(i % 2 ? 5 : -5)}deg` }] }}>
            <Can product={can} height={(cans.length > 3 ? 150 : 172) * u} />
          </View>
        ))}
      </View>
      <View style={[styles.panel, { paddingHorizontal: 26 * u, paddingTop: 20 * u, paddingBottom: 18 * u }]}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 11 * u }}>
          {facts.map((f) => (
            <View key={f.label} style={{ width: '50%', paddingRight: 8 * u }}>
              <Text maxFontSizeMultiplier={1} color="#ABABC0" style={small}>
                {f.label}
              </Text>
              <Text
                maxFontSizeMultiplier={1} color="#FFFFFF" numberOfLines={1} adjustsFontSizeToFit
                style={{ fontFamily: fonts.display, fontSize: (f.value.length > 11 ? 12.5 : 18) * u, lineHeight: 25 * u }}>
                {f.value}
              </Text>
            </View>
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 * u, marginTop: 'auto' }}>
          <LogoMark size={26 * u} color={brand.lime} bolt={brand.night} />
          <Text maxFontSizeMultiplier={1} color="#FFFFFF" style={{ fontFamily: fonts.display, fontSize: 14 * u, lineHeight: 20 * u }}>
            {APP_NAME}
          </Text>
          {w.isSample ? (
            <Text maxFontSizeMultiplier={1} color="#ABABC0" style={[small, { marginLeft: 'auto' }]}>
              Sample drinks
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.displayHeavy },
  cans: { flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' },
  panel: { flex: 1, backgroundColor: brand.night },
});

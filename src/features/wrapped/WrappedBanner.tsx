import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { formatVolume, plural } from '@/domain/format';
import type { Totals } from '@/domain/stats';
import type { ProductSnapshot } from '@/domain/types';
import { brand, onBrand, radius, space } from '@/theme/tokens';

interface Props {
  year: string;
  totals: Totals;
  /** Up to three cans of the year. */
  cans: readonly ProductSnapshot[];
}

/** The way into the yearly recap from Home and Statistics. */
export function WrappedBanner({ year, totals, cans }: Props) {
  return (
    <Tappable
      hitSlop={0}
      accessibilityLabel={`Your ${year} Wrapped. ${plural(totals.drinks, 'drink')} so far. Open`}
      onPress={() => router.push('/wrapped')}
      style={styles.card}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" color={onBrand}>
          Your {year}
        </Text>
        <Text variant="title" color={onBrand} numberOfLines={1} adjustsFontSizeToFit>
          Wrapped
        </Text>
        <Text variant="small" color={onBrand}>
          {plural(totals.drinks, 'drink')}, {formatVolume(totals.volumeMl)}
        </Text>
      </View>
      <View style={styles.cans}>
        {cans.slice(0, 3).map((can, i) => (
          <View key={i} style={{ transform: [{ rotate: `${(i - 1) * 9}deg` }, { translateY: i === 1 ? 6 : 18 }] }}>
            <Can product={can} height={100} />
          </View>
        ))}
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: brand.lime, borderRadius: radius.card, padding: space.xl, paddingRight: space.lg, minHeight: 124,
    flexDirection: 'row', alignItems: 'center', gap: space.md, overflow: 'hidden',
  },
  cans: { flexDirection: 'row', gap: -8, height: 72, alignItems: 'flex-start' },
});

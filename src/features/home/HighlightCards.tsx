import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { completion, type CollectionSummary } from '@/domain/collection';
import { plural } from '@/domain/format';
import type { Ranked, Totals } from '@/domain/stats';
import type { ProductSnapshot } from '@/domain/types';
import { WrappedBanner } from '@/features/wrapped/WrappedBanner';
import { brand, onBrand, radius, space } from '@/theme/tokens';

interface Props {
  favourite: Ranked | undefined;
  collection: CollectionSummary;
  year: string;
  yearTotals: Totals;
  yearCans: readonly ProductSnapshot[];
}

export function HighlightCards({ favourite, collection, year, yearTotals, yearCans }: Props) {
  const { discovered, catalogueSize } = collection;
  return (
    <View style={{ gap: space.md }}>
      <View style={styles.pair}>
        {favourite ? (
          <Tappable
            hitSlop={0}
            accessibilityLabel={`Favourite brand, ${favourite.label}, ${plural(favourite.count, 'drink')}. Open statistics`}
            onPress={() => router.navigate('/statistics')}
            style={[styles.card, { backgroundColor: brand.blue }]}>
            <Text variant="label" color={onBrand}>
              Favourite brand
            </Text>
            <Text variant="heading" color={onBrand} numberOfLines={2}>
              {favourite.label}
            </Text>
            <Text variant="small" color={onBrand}>
              {plural(favourite.count, 'drink')}
            </Text>
            <View style={styles.can}>
              <Can product={favourite.sample} height={128} />
            </View>
          </Tappable>
        ) : null}
        <Tappable
          hitSlop={0}
          accessibilityLabel={`Collection, ${discovered} of ${catalogueSize} drinks found. Open collection`}
          onPress={() => router.navigate('/collection')}
          style={[styles.card, { backgroundColor: brand.orange }]}>
          <Text variant="label" color={onBrand}>
            Collection
          </Text>
          <Text variant="figure" color={onBrand}>
            {discovered}
          </Text>
          <Text variant="small" color={onBrand}>
            of {catalogueSize} drinks found
          </Text>
          <View style={{ marginTop: 'auto' }}>
            <ProgressBar value={completion(collection)} color={onBrand} track="rgba(21,21,31,0.2)" />
          </View>
        </Tappable>
      </View>
      <WrappedBanner year={year} totals={yearTotals} cans={yearCans} />
    </View>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: space.md },
  card: { flex: 1, minHeight: 176, borderRadius: radius.card, padding: space.lg, gap: 2, overflow: 'hidden' },
  can: { position: 'absolute', right: 14, bottom: -44, transform: [{ rotate: '14deg' }] },
});

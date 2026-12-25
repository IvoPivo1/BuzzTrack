import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Icon } from '@/components/ui/Icon';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import type { CollectionSummary } from '@/domain/collection';
import { formatVolume, plural } from '@/domain/format';
import type { Ranked, Totals } from '@/domain/stats';
import { brand, onBrand, radius, space } from '@/theme/tokens';

interface Props {
  favourite: Ranked | undefined;
  collection: CollectionSummary;
  year: string;
  yearTotals: Totals;
}

export function HighlightCards({ favourite, collection, year, yearTotals }: Props) {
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
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${catalogueSize ? (discovered / catalogueSize) * 100 : 0}%` }]} />
          </View>
        </Tappable>
      </View>
      <Tappable
        hitSlop={0}
        accessibilityLabel={`${year} so far, ${plural(yearTotals.drinks, 'drink')}. Open this year's statistics`}
        onPress={() => router.navigate({ pathname: '/statistics', params: { range: 'year' } })}
        style={[styles.year, { backgroundColor: '#7443EC' }]}>
        <View style={{ flex: 1 }}>
          <Text variant="label" color="#FFFFFF">
            {year} so far
          </Text>
          <Text variant="title" color="#FFFFFF">
            {plural(yearTotals.drinks, 'drink')}
          </Text>
          <Text variant="label" color="#FFFFFF">
            {formatVolume(yearTotals.volumeMl)} in total
          </Text>
        </View>
        <Icon name="chevron-forward" color="#FFFFFF" />
      </Tappable>
    </View>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: space.md },
  card: { flex: 1, minHeight: 176, borderRadius: radius.card, padding: space.lg, gap: 2, overflow: 'hidden' },
  can: { position: 'absolute', right: 14, bottom: -44, transform: [{ rotate: '14deg' }] },
  track: { marginTop: 'auto', height: 12, borderRadius: 6, backgroundColor: 'rgba(21,21,31,0.2)' },
  fill: { height: 12, minWidth: 12, borderRadius: 6, backgroundColor: onBrand },
  year: { borderRadius: radius.card, padding: space.xl, flexDirection: 'row', alignItems: 'center', gap: space.md },
});

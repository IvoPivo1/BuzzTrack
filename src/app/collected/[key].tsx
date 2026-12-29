import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { LockedCan } from '@/components/drinks/Can';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { StatRow } from '@/components/ui/StatRow';
import { Text } from '@/components/ui/Text';
import { summariseCollection } from '@/domain/collection';
import { dayLabel } from '@/domain/dates';
import { formatMg, formatVolume, plural } from '@/domain/format';
import { albumItems } from '@/features/collection/album';
import { DrinkBanner } from '@/features/DrinkBanner';
import { RatingSection } from '@/features/RatingSection';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** One place in the album, found or not. */
export default function AlbumPlace() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const theme = useTheme();
  const today = useToday();
  const { entries, catalogue, products } = useAppData();
  const item = useMemo(
    () => albumItems(summariseCollection(entries, catalogue).items, products).find((i) => i.key === key),
    [entries, catalogue, products, key],
  );
  if (!item) {
    return (
      <Sheet title="Collection">
        <EmptyState title="That drink is gone" message="Its last entry was deleted, so it left your collection." />
      </Sheet>
    );
  }
  const { product, found } = item;
  const canLog = products.some((p) => p.id === key);
  return (
    <Sheet
      title={found ? 'In your collection' : 'Not found yet'}
      footer={
        canLog ? (
          <Button
            label={found ? 'Log it again' : 'Log this drink'}
            onPress={() => router.push({ pathname: '/log/[productId]', params: { productId: key } })}
          />
        ) : undefined
      }>
      {found ? (
        <DrinkBanner product={product} />
      ) : (
        <View style={[styles.locked, { backgroundColor: theme.sunken }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text variant="label" tone="textMuted">
              {product.brand}
            </Text>
            <Text variant="title" numberOfLines={3} adjustsFontSizeToFit>
              {product.name}
            </Text>
            <Text variant="small" tone="textMuted">
              {product.flavour}
            </Text>
          </View>
          <View style={styles.can}>
            <LockedCan height={190} fill={theme.line} ink={theme.textMuted} />
          </View>
        </View>
      )}
      {found ? null : <Text tone="textMuted">Log it when you come across one and it takes its place in your album.</Text>}
      {found && canLog ? <RatingSection productId={key} /> : null}
      <Card style={{ gap: 0, paddingVertical: space.xs }}>
        {found ? (
          <>
            <StatRow label="Found" value={dayLabel(found.firstDate, today)} />
            <StatRow label="Had" value={plural(found.count, 'time')} />
            <StatRow label="Last time" value={dayLabel(found.lastDate, today)} last={product.volumeMl === 0} />
          </>
        ) : null}
        {product.volumeMl > 0 ? (
          <>
            <StatRow label="Can size" value={formatVolume(product.volumeMl)} />
            <StatRow label="Caffeine per can" value={product.caffeineMg === null ? 'Not listed' : formatMg(product.caffeineMg)} last />
          </>
        ) : null}
      </Card>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  locked: { flexDirection: 'row', alignItems: 'center', gap: space.lg, overflow: 'hidden', borderRadius: radius.card, paddingLeft: space.xl, height: 164 },
  can: { transform: [{ rotate: '8deg' }], marginRight: space.xl, marginTop: space.xxl },
});

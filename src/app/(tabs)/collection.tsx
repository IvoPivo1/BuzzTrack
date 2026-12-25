import { router } from 'expo-router';
import { useMemo } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Can } from '@/components/drinks/Can';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenTitle, TAB_BAR_SPACE } from '@/components/ui/Screen';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { summariseCollection, type CollectedProduct } from '@/domain/collection';
import { dayLabel } from '@/domain/dates';
import { plural } from '@/domain/format';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { useToast } from '@/state/Toast';
import { brand, gutter, maxContentWidth, onBrand, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export default function Collection() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { width } = useWindowDimensions();
  const { entries, catalogue } = useAppData();
  const { showToast } = useToast();
  const { items, discovered, catalogueSize } = useMemo(() => summariseCollection(entries, catalogue), [entries, catalogue]);
  const columns = width >= 560 ? 4 : width >= 340 ? 3 : 2;

  const open = (item: CollectedProduct) => {
    if (item.productId) router.push({ pathname: '/log/[productId]', params: { productId: item.productId } });
    else showToast({ text: `${item.product.name} was deleted from your drinks`, detail: 'Its past entries are still in History' });
  };

  return (
    <FlatList
      key={columns}
      numColumns={columns}
      data={items}
      keyExtractor={(i) => i.key}
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
      columnWrapperStyle={{ gap: space.sm }}
      ListHeaderComponent={
        <View style={{ gap: space.xl, marginBottom: space.sm }}>
          <ScreenTitle title="Collection" />
          <View accessible style={styles.progress}>
            <Text variant="figure" color={onBrand}>
              {discovered} of {catalogueSize}
            </Text>
            <Text variant="label" color={onBrand}>
              {catalogueSize - discovered > 0 ? `${catalogueSize - discovered} drinks still to find` : 'You found every drink'}
            </Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${catalogueSize ? (discovered / catalogueSize) * 100 : 0}%` }]} />
            </View>
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <Tappable
          hitSlop={0}
          onPress={() => open(item)}
          accessibilityLabel={`${item.product.brand} ${item.product.name}, ${plural(item.count, 'drink')}, found ${dayLabel(item.firstDate, today)}`}
          accessibilityHint="Logs this drink again"
          style={[styles.item, { backgroundColor: theme.surface, maxWidth: `${100 / columns}%` }]}>
          <Can product={item.product} height={104} />
          <View style={{ alignItems: 'center' }}>
            <Text variant="label" numberOfLines={2} style={styles.name}>
              {item.product.name}
            </Text>
            <Text variant="small" tone="textMuted" numberOfLines={1}>
              {item.product.brand}
            </Text>
          </View>
          <View style={[styles.count, { backgroundColor: theme.sunken }]}>
            <Text variant="small">×{item.count}</Text>
          </View>
        </Tappable>
      )}
      ListEmptyComponent={
        <EmptyState
          title="Your shelf is empty"
          message="Every new drink you log gets its own place here."
          action={{ label: 'Log a drink', onPress: () => router.push('/log') }}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, gap: space.sm, width: '100%', maxWidth: maxContentWidth + gutter * 2, alignSelf: 'center' },
  progress: { backgroundColor: brand.orange, borderRadius: radius.card, padding: space.xl, gap: 2 },
  track: { marginTop: space.md, height: 12, borderRadius: 6, backgroundColor: 'rgba(21,21,31,0.2)' },
  fill: { height: 12, minWidth: 12, borderRadius: 6, backgroundColor: onBrand },
  item: { flex: 1, alignItems: 'center', gap: space.sm, borderRadius: radius.card, paddingTop: space.lg, paddingBottom: space.md, paddingHorizontal: space.sm },
  name: { textAlign: 'center' },
  count: { position: 'absolute', right: 8, top: 8, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
});

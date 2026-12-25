import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { canScale } from '@/components/drinks/canShape';
import { Text } from '@/components/ui/Text';
import type { Product } from '@/domain/types';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** A can a friend found. Looks like the album, without how often. */
export const FriendCan = memo(function FriendCan({ product }: { product: Product }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`${product.brand} ${product.name}`} style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={[styles.stage, { backgroundColor: product.art.accent }]}>
        <Can product={product} height={104 * canScale(product.volumeMl)} />
      </View>
      <View style={styles.words}>
        <Text variant="label" numberOfLines={2}>
          {product.name}
        </Text>
        <Text variant="small" tone="textMuted" numberOfLines={1}>
          {product.brand}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.card, padding: 6 },
  stage: { height: 128, borderRadius: radius.card - 6, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: space.md },
  words: { paddingHorizontal: 6, paddingTop: space.sm, paddingBottom: 6 },
});

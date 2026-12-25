import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Can, LockedCan } from '@/components/drinks/Can';
import { canScale } from '@/components/drinks/canShape';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { plural } from '@/domain/format';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import type { AlbumItem } from './album';

interface Props {
  item: AlbumItem;
  onPress: (item: AlbumItem) => void;
}

/** A place in the album: the drink on its own colour, or its outline while it is missing. */
export const AlbumCard = memo(function AlbumCard({ item, onPress }: Props) {
  const theme = useTheme();
  const { product, found } = item;
  const height = 104 * canScale(product.volumeMl || 500);
  return (
    <Tappable
      hitSlop={0}
      onPress={() => onPress(item)}
      accessibilityLabel={`${product.brand} ${product.name}, ${product.flavour ? `${product.flavour}, ` : ''}${found ? `found, had ${plural(found.count, 'time')}` : 'not found yet'}`}
      style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={[styles.stage, { backgroundColor: found ? product.art.accent : theme.sunken }]}>
        {found ? <Can product={product} height={height} /> : <LockedCan height={height} fill={theme.line} ink={theme.textMuted} />}
      </View>
      <View style={styles.words}>
        <Text variant="label" tone={found ? 'text' : 'textMuted'} numberOfLines={2}>
          {product.name}
        </Text>
        <Text variant="small" tone="textMuted" numberOfLines={1}>
          {product.isCustom ? product.brand : product.flavour}
        </Text>
      </View>
      {found ? (
        <View style={[styles.count, { backgroundColor: theme.surface }]}>
          <Text variant="small" maxFontSizeMultiplier={1.2}>
            ×{found.count}
          </Text>
        </View>
      ) : null}
    </Tappable>
  );
});

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.card, padding: 6 },
  stage: { height: 128, borderRadius: radius.card - 6, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: space.md },
  words: { paddingHorizontal: 6, paddingTop: space.sm, paddingBottom: 6 },
  count: { position: 'absolute', right: 12, top: 12, borderRadius: radius.pill, paddingHorizontal: 7, paddingVertical: 1 },
});

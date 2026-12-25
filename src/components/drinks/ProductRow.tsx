import { memo } from 'react';
import { View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { formatMg, formatVolume } from '@/domain/format';
import type { Product } from '@/domain/types';
import { brand, onBrand, radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Can } from './Can';

interface Props {
  product: Product;
  onPress: (product: Product) => void;
  /** One-tap logging with the product's default values. */
  onQuickLog?: (product: Product) => void;
}

export const ProductRow = memo(function ProductRow({ product, onPress, onQuickLog }: Props) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.surface, borderRadius: radius.card, paddingRight: 12 }}>
      <Tappable
        hitSlop={0}
        onPress={() => onPress(product)}
        accessibilityLabel={`${product.brand} ${product.name}, ${product.flavour}`}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12 }}>
        <Can product={product} height={66} />
        <View style={{ flex: 1 }}>
          <Text variant="strong" numberOfLines={1}>
            {product.name}
          </Text>
          <Text variant="small" tone="textMuted" numberOfLines={1}>
            {product.brand}
            {product.flavour ? `, ${product.flavour.toLowerCase()}` : ''}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
            <Text variant="small">{product.caffeineMg === null ? 'Caffeine not listed' : formatMg(product.caffeineMg)}</Text>
            <Text variant="small">{formatVolume(product.volumeMl)}</Text>
          </View>
        </View>
      </Tappable>
      {onQuickLog ? (
        <IconButton
          icon="add"
          label={`Log ${product.brand} ${product.name} now`}
          onPress={() => onQuickLog(product)}
          background={brand.lime}
          color={onBrand}
        />
      ) : null}
    </View>
  );
});

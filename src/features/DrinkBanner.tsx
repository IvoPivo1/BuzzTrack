import { View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { inkOn } from '@/components/drinks/canShape';
import { Text } from '@/components/ui/Text';
import type { ProductSnapshot } from '@/domain/types';
import { radius, space } from '@/theme/tokens';

/** The chosen drink on a field of its own colour. */
export function DrinkBanner({ product }: { product: ProductSnapshot }) {
  const ink = inkOn(product.art.accent);
  return (
    <View
      style={{
        flexDirection: 'row', alignItems: 'center', gap: space.lg, overflow: 'hidden',
        backgroundColor: product.art.accent, borderRadius: radius.card, paddingLeft: space.xl, height: 164,
      }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="label" color={ink}>
          {product.brand}
        </Text>
        <Text variant="title" color={ink} numberOfLines={3} adjustsFontSizeToFit>
          {product.name}
        </Text>
        <Text variant="small" color={ink} numberOfLines={2}>
          {product.flavour}
        </Text>
      </View>
      <View style={{ transform: [{ rotate: '8deg' }], marginRight: space.xl, marginTop: space.xxl }}>
        <Can product={product} height={190} />
      </View>
    </View>
  );
}

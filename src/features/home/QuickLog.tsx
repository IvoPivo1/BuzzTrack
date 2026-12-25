import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Icon } from '@/components/ui/Icon';
import { ChipRow } from '@/components/ui/ChipRow';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import type { Product } from '@/domain/types';
import { useLogDrink } from '@/features/useLogDrink';
import { brand, onBrand, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Your usual drinks. One tap logs another with the usual values. */
export function QuickLog({ products }: { products: readonly Product[] }) {
  const theme = useTheme();
  const log = useLogDrink();
  return (
    <ChipRow>
      {products.map((p) => (
        <Tappable
          key={p.id}
          hitSlop={0}
          accessibilityLabel={`Log ${p.brand} ${p.name} now`}
          onPress={() => log(p)}
          style={[styles.item, { backgroundColor: theme.surface }]}>
          <Can product={p} height={92} />
          <View style={styles.plus}>
            <Icon name="add" size={18} color={onBrand} />
          </View>
          <Text variant="label" numberOfLines={2} style={styles.name}>
            {p.name}
          </Text>
        </Tappable>
      ))}
    </ChipRow>
  );
}

const styles = StyleSheet.create({
  item: { width: 116, borderRadius: radius.card, alignItems: 'center', gap: space.sm, paddingTop: space.lg, paddingBottom: space.md, paddingHorizontal: space.sm },
  plus: {
    position: 'absolute', right: 10, top: 10, width: 28, height: 28, borderRadius: 14,
    backgroundColor: brand.lime, alignItems: 'center', justifyContent: 'center',
  },
  name: { textAlign: 'center' },
});

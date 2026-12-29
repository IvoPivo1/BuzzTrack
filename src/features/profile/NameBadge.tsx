import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import type { Badge } from '@/domain/types';
import { brand, radius } from '@/theme/tokens';

const LABEL: Record<Badge, string> = { owner: 'Owner' };

/** Stands beside a name. Only the database can give one, so it can't be copied by changing a name. */
export function NameBadge({ badge, background = brand.orange }: { badge: Badge; background?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Icon name="flash" size={12} color={brand.night} />
      <Text variant="label" color={brand.night} maxFontSizeMultiplier={1.3} style={{ fontSize: 12, lineHeight: 16 }}>
        {LABEL[badge]}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 3, borderRadius: radius.pill,
    paddingLeft: 6, paddingRight: 9, paddingVertical: 2,
  },
});

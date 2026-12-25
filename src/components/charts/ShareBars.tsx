import { View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Text } from '@/components/ui/Text';
import { formatNumber } from '@/domain/format';
import type { Ranked } from '@/domain/stats';
import { useTheme } from '@/theme/useTheme';

interface Props {
  items: readonly Ranked[];
  detail: (item: Ranked) => string;
  limit?: number;
}

/** Ranked horizontal bars. Length is relative to the leader, the number is the real share. */
export function ShareBars({ items, detail, limit = 5 }: Props) {
  const theme = useTheme();
  const top = items[0]?.count ?? 1;
  return (
    <View style={{ gap: 14 }}>
      {items.slice(0, limit).map((item) => (
        <View key={item.key} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Can product={item.sample} height={52} />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text variant="strong" numberOfLines={1} style={{ flexShrink: 1 }}>
                {item.label}
              </Text>
              <Text variant="strong">{formatNumber(item.share * 100)}%</Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.sunken }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.mark, width: `${(item.count / top) * 100}%` }} />
            </View>
            <Text variant="small" tone="textMuted">
              {detail(item)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

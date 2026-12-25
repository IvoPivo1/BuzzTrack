import { useState } from 'react';
import { View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { formatNumber } from '@/domain/format';
import type { Ranked } from '@/domain/stats';
import { useTheme } from '@/theme/useTheme';

interface Props {
  items: readonly Ranked[];
  detail: (item: Ranked) => string;
  limit?: number;
  /** What the hidden rows are, for "12 more brands". */
  noun: { one: string; many: string };
}

/** Rows added by each tap on "Show more". Keeps a log with thousands of drinks quick. */
const MORE = 20;

/** Small shares are not nothing. */
const percent = (share: number) => (share < 0.01 ? 'under 1%' : `${formatNumber(share * 100)}%`);

/** Ranked horizontal bars. Length is relative to the leader, the number is the real share. */
export function ShareBars({ items, detail, limit = 5, noun }: Props) {
  const theme = useTheme();
  const [shown, setShown] = useState(limit);
  const top = items[0]?.value ?? 1;
  const hidden = items.slice(shown);
  const hiddenShare = hidden.reduce((sum, i) => sum + i.share, 0);
  return (
    <View style={{ gap: 14 }}>
      {items.slice(0, shown).map((item) => (
        <View key={item.key} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Can product={item.sample} height={52} />
          <View style={{ flex: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text variant="strong" numberOfLines={1} style={{ flexShrink: 1 }}>
                {item.label}
              </Text>
              <Text variant="strong">{percent(item.share)}</Text>
            </View>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.sunken }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.mark, width: `${(item.value / top) * 100}%` }} />
            </View>
            <Text variant="small" tone="textMuted">
              {detail(item)}
            </Text>
          </View>
        </View>
      ))}
      {hidden.length > 0 || shown > limit ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, minHeight: 32 }}>
          <Text variant="small" tone="textMuted" style={{ flexShrink: 1 }}>
            {hidden.length > 0 ? `${hidden.length} more ${hidden.length === 1 ? noun.one : noun.many}, ${percent(hiddenShare)}` : ''}
          </Text>
          <Tappable hitSlop={12} onPress={() => setShown(hidden.length > 0 ? shown + MORE : limit)}>
            <Text variant="label" tone="accent">
              {hidden.length > 0 ? 'Show more' : 'Show fewer'}
            </Text>
          </Tappable>
        </View>
      ) : null}
    </View>
  );
}

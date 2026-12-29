import { memo } from 'react';
import { View } from 'react-native';

import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { formatMg, formatPaid, formatVolume } from '@/domain/format';
import type { Currency, DrinkEntry } from '@/domain/types';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Can } from './Can';

interface Props {
  entry: DrinkEntry;
  /** The one the rest of the app counts in. */
  currency: Currency;
  /** Printed under the time, for lists that mix days. */
  day?: string;
  onPress: (entry: DrinkEntry) => void;
}

/** A logged drink. Opens the entry for editing. */
export const EntryRow = memo(function EntryRow({ entry, currency, day, onPress }: Props) {
  const theme = useTheme();
  const { product } = entry;
  const caffeine = entry.caffeineMg === null ? 'Caffeine unknown' : formatMg(entry.caffeineMg);
  const price = entry.price === null ? 'No price' : formatPaid(entry.price, entry.currency, currency);
  return (
    <Tappable
      onPress={() => onPress(entry)}
      hitSlop={0}
      accessibilityLabel={`${product.brand} ${product.name}, ${day ? `${day} ` : ''}${entry.localTime}, ${caffeine}, ${formatVolume(entry.volumeMl)}, ${price}`}
      accessibilityHint="Opens the drink so you can edit it"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: theme.surface, borderRadius: radius.card, padding: 12, paddingRight: 16 }}>
      <Can product={product} height={66} />
      <View style={{ flex: 1, gap: 1 }}>
        <Text variant="strong" numberOfLines={1}>
          {product.name}
        </Text>
        <Text variant="small" tone="textMuted" numberOfLines={1}>
          {product.brand}, {formatVolume(entry.volumeMl)}
        </Text>
        {entry.note ? (
          <Text variant="small" tone="textMuted" numberOfLines={1} style={{ fontStyle: 'italic' }}>
            {entry.note}
          </Text>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
          <Text variant="small">{caffeine}</Text>
          <Text variant="small" tone={entry.price === null ? 'textMuted' : 'text'}>
            {price}
          </Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text variant="label">{entry.localTime}</Text>
        {day ? (
          <Text variant="small" tone="textMuted">
            {day}
          </Text>
        ) : null}
      </View>
    </Tappable>
  );
});

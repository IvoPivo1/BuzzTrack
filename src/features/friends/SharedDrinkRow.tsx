import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Can } from '@/components/drinks/Can';
import { Icon } from '@/components/ui/Icon';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { countReactions, REACTION_KEYS, REACTIONS, type ReactionKey, type SharedDrink } from '@/domain/friends';
import type { Product } from '@/domain/types';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const SAID: Record<ReactionKey, string> = { yum: 'Yum', love: 'Love it', laugh: 'Funny', wow: 'Wow', eyes: 'I see you', sleepy: 'Go to sleep' };

interface Props {
  drink: SharedDrink;
  product: Product;
  /** Who had it. */
  name: string;
  me: string;
  onReact: (emoji: ReactionKey | null) => void;
}

/** A friend's drink of today, with the reactions to it. */
export function SharedDrinkRow({ drink, product, name, me, onReact }: Props) {
  const theme = useTheme();
  const [choosing, setChoosing] = useState(false);
  const own = drink.reactions.find((r) => r.by === me)?.emoji ?? null;
  const pick = (emoji: ReactionKey) => {
    setChoosing(false);
    onReact(emoji === own ? null : emoji);
  };
  return (
    <View style={[styles.card, { backgroundColor: theme.surface }]}>
      <View style={styles.row}>
        <Can product={product} height={58} />
        <View accessible style={{ flex: 1 }}>
          <Text variant="small" tone="textMuted" numberOfLines={1}>
            {name} had
          </Text>
          <Text variant="strong" numberOfLines={1}>
            {product.name}
          </Text>
          <Text variant="small" tone="textMuted" numberOfLines={1}>
            {product.brand}
          </Text>
        </View>
        <Tappable
          hitSlop={8} accessibilityLabel={own ? `Change your reaction, ${SAID[own]}` : `React to ${name}'s ${product.name}`}
          accessibilityState={{ expanded: choosing }} onPress={() => setChoosing(!choosing)}
          style={[styles.react, { backgroundColor: theme.sunken }]}>
          {own ? <Text style={styles.emoji}>{REACTIONS[own]}</Text> : <Icon name="happy-outline" size={22} color={theme.text} />}
        </Tappable>
      </View>
      {choosing ? (
        <View style={[styles.picker, { backgroundColor: theme.sunken }]}>
          {REACTION_KEYS.map((key) => (
            <Tappable
              key={key} hitSlop={0} accessibilityLabel={key === own ? `${SAID[key]}, take back` : SAID[key]} accessibilityState={{ selected: key === own }}
              onPress={() => pick(key)} style={[styles.choice, key === own && { backgroundColor: theme.surface }]}>
              <Text style={styles.emoji}>{REACTIONS[key]}</Text>
            </Tappable>
          ))}
        </View>
      ) : null}
      {drink.reactions.some((r) => r.by !== me) ? (
        <View style={styles.counts}>
          {countReactions(drink.reactions).map(({ emoji, count }) => (
            <Text key={emoji} variant="small" accessibilityLabel={`${SAID[emoji]}, ${count}`}>
              {REACTIONS[emoji]} {count}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, padding: space.md, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  react: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  picker: { flexDirection: 'row', justifyContent: 'space-between', borderRadius: radius.pill, padding: 2 },
  choice: { flex: 1, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 22, lineHeight: 28 },
  counts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});

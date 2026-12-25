import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { friendName, type Friend } from '@/domain/friends';
import { Avatar } from '@/features/profile/Avatar';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface Props {
  friend: Pick<Friend, 'name' | 'avatar'>;
  detail: string;
  /** Opens the friend. Left out while there is nothing to open. */
  onPress?: () => void;
  /** Buttons below the name. */
  children?: ReactNode;
}

export function FriendRow({ friend, detail, onPress, children }: Props) {
  const theme = useTheme();
  const name = friendName(friend);
  const card = [styles.card, { backgroundColor: theme.surface }];
  const content = (
    <View style={styles.row}>
      <Avatar uri={friend.avatar} size={48} background={theme.sunken} color={theme.textMuted} />
      <View style={{ flex: 1 }}>
        <Text variant="strong" numberOfLines={1}>
          {name}
        </Text>
        <Text variant="small" tone="textMuted">
          {detail}
        </Text>
      </View>
      {onPress ? <Icon name="chevron-forward" size={20} color={theme.textMuted} /> : null}
    </View>
  );
  if (onPress) {
    return (
      <Tappable hitSlop={0} accessibilityLabel={`${name}, ${detail}`} onPress={onPress} style={card}>
        {content}
      </Tappable>
    );
  }
  return (
    <View style={card}>
      {content}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, padding: space.md, gap: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
});

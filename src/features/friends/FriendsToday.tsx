import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { friendName, REACTIONS } from '@/domain/friends';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { space } from '@/theme/tokens';

import { SharingAsk } from './SharingAsk';
import { SharedDrinkRow } from './SharedDrinkRow';
import { useFriendsToday } from './useFriendsToday';

const ON_HOME = 4;

interface Props {
  today: string;
  /** Only this friend's drinks. */
  friendId?: string;
  /** On the friends screen itself: shows everything and needs no link to it. */
  whole?: boolean;
}

/**
 * What friends had today, and who reacted to the user's own drinks. Takes no room while there is nothing
 * to show, so without friends or a connection the screen looks as it did.
 */
export function FriendsToday({ today, friendId, whole }: Props) {
  const { account } = useAccount();
  const { catalogue } = useAppData();
  const me = account?.id ?? '';
  const { friends, theirs, mine, react } = useFriendsToday(today, me);
  const byId = useMemo(() => new Map(catalogue.map((p) => [p.id, p])), [catalogue]);
  const names = new Map(friends.map((f) => [f.id, friendName(f)]));

  // A drink that is newer than this phone's catalogue shows up once the catalogue has caught up.
  const rows = theirs.flatMap((drink) => {
    const product = byId.get(drink.productId);
    const name = names.get(drink.ownerId);
    return product && name && (!friendId || drink.ownerId === friendId) ? [{ drink, product, name }] : [];
  });
  const shown = whole ? rows : rows.slice(0, ON_HOME);
  const reactions = friendId ? [] : mine.flatMap((d) => {
    const product = byId.get(d.productId);
    return product ? d.reactions.flatMap((r) => (r.by && names.has(r.by) ? [{ key: `${d.entryId}/${r.by}`, text: `${names.get(r.by)} ${REACTIONS[r.emoji]} your ${product.name}` }] : [])) : [];
  });
  const ask = friends.length > 0 && !friendId ? <SharingAsk accountId={me} /> : null;
  if (rows.length === 0 && reactions.length === 0) return ask;

  return (
    <>
      {ask}
      <Section
        title={friendId ? 'Today' : 'Friends today'}
        action={whole ? undefined : { label: rows.length > shown.length ? `See all ${rows.length}` : 'Friends', onPress: () => router.push('/friends') }}>
        <View style={{ gap: space.sm }}>
          {reactions.length > 0 ? (
            <Card style={{ gap: space.xs }}>
              {reactions.map((r) => (
                <Text key={r.key}>{r.text}</Text>
              ))}
            </Card>
          ) : null}
          {shown.map(({ drink, product, name }) => (
            <SharedDrinkRow
              key={`${drink.ownerId}/${drink.entryId}`} drink={drink} product={product} name={name} me={me}
              onReact={(emoji) => void react(drink, emoji)}
            />
          ))}
        </View>
      </Section>
    </>
  );
}

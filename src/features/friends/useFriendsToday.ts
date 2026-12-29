import { useCallback, useState } from 'react';

import { friendsToday, listFriends, reactToDrink } from '@/cloud/friends';
import { withReaction, type ReactionKey, type SharedDrink } from '@/domain/friends';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';

import { useOnline } from './useOnline';

const keyOf = (d: SharedDrink) => `${d.ownerId}/${d.entryId}`;

/** What friends had today. A reaction shows at once and goes back when it can't be sent. */
export function useFriendsToday(today: string, me: string) {
  const { showToast } = useToast();
  const load = useCallback(async () => {
    const [friends, drinks] = await Promise.all([listFriends(), friendsToday(today)]);
    return { friends: friends.filter((f) => f.state === 'friend'), drinks };
  }, [today]);
  const { data, reload } = useOnline(load);
  /** Reactions on their way to the server. */
  const [sending, setSending] = useState<Readonly<Record<string, ReactionKey | null>>>({});

  const react = async (drink: SharedDrink, emoji: ReactionKey | null) => {
    const key = keyOf(drink);
    haptics.tap();
    setSending((s) => ({ ...s, [key]: emoji }));
    try {
      if (!(await reactToDrink(drink, emoji))) showToast({ text: 'That drink is no longer shared' });
      await reload();
    } catch {
      showToast({ text: "Your reaction didn't reach the server", detail: 'Check your internet and try again' });
    } finally {
      setSending(({ [key]: _, ...rest }) => rest);
    }
  };

  const drinks = (data?.drinks ?? []).map((d) =>
    keyOf(d) in sending ? { ...d, reactions: withReaction(d.reactions, me, sending[keyOf(d)]) } : d,
  );
  return {
    friends: data?.friends ?? [],
    /** Of friends, newest first. */
    theirs: drinks.filter((d) => d.ownerId !== me),
    /** The user's own that someone reacted to. */
    mine: drinks.filter((d) => d.ownerId === me && d.reactions.length > 0),
    react,
  };
}

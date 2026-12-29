import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { acceptFriend, listBlocked, listFriends, myFriendCode, removeFriend, unblockPerson } from '@/cloud/friends';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { plural } from '@/domain/format';
import { friendName, groupFriends, type BlockedPerson, type Friend } from '@/domain/friends';
import { useToast } from '@/state/Toast';
import { useToday } from '@/state/useToday';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

import { AddFriendForm } from './AddFriendForm';
import { FriendRow } from './FriendRow';
import { FriendsToday } from './FriendsToday';
import { InviteCard } from './InviteCard';
import { ReportButton } from './ReportButton';
import { SharingSection } from './SharingSection';
import { PROBLEM_TEXT, useOnline } from './useOnline';

const load = async () => {
  const [code, friends, blocked] = await Promise.all([myFriendCode(), listFriends(), listBlocked()]);
  return { code, blocked, ...groupFriends(friends) };
};

/** Requests, friends and ways to add more, for someone who is signed in. */
export function FriendsList({ invited }: { invited: string | null }) {
  const { showToast } = useToast();
  const today = useToday();
  const { data, problem, reload } = useOnline(load);
  const [declining, setDeclining] = useState<Friend | null>(null);
  /** Whose request is being answered. */
  const [busy, setBusy] = useState<string | null>(null);

  if (!data) {
    if (!problem) return <Text tone="textMuted">Getting your friends…</Text>;
    return <EmptyState {...PROBLEM_TEXT[problem]} action={{ label: 'Try again', onPress: () => void reload() }} />;
  }

  const answer = async (friend: Pick<Friend, 'id'>, action: () => Promise<{ text: string; detail?: string }>) => {
    setBusy(friend.id);
    try {
      showToast(await action());
      await reload();
    } catch {
      showToast({ text: "That didn't reach the server", detail: 'Check your internet and try again' });
    } finally {
      setBusy(null);
    }
  };
  const accept = (friend: Friend) =>
    answer(friend, async () => {
      const accepted = await acceptFriend(friend.id);
      if (!accepted) return { text: 'The request was taken back' };
      haptics.success();
      return { text: `You and ${friendName(friend)} are friends now` };
    });
  const remove = (friend: Friend, text: string) =>
    answer(friend, async () => {
      await removeFriend(friend.id);
      return { text };
    });
  const unblock = (person: BlockedPerson) =>
    answer(person, async () => {
      await unblockPerson(person.id);
      return { text: `${friendName(person)} is unblocked`, detail: 'You can add each other again' };
    });

  return (
    <>
      {problem ? (
        <Text variant="small" tone="textMuted" accessibilityLiveRegion="polite">
          {problem === 'offline' ? 'No connection. This is how it was last time.' : "This couldn't be updated just now."}
        </Text>
      ) : null}

      {data.incoming.length > 0 ? (
        <Section title="Wants to be your friend">
          <View style={{ gap: space.sm }}>
            {data.incoming.map((f) => (
              <FriendRow key={f.id} friend={f} detail="Accept to see each other's name, picture and cans">
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Button label="Accept" style={{ flex: 1 }} disabled={busy !== null} onPress={() => void accept(f)} />
                  <Button label="Decline" kind="secondary" style={{ flex: 1 }} disabled={busy !== null} onPress={() => setDeclining(f)} />
                </View>
                <ReportButton person={f} disabled={busy !== null} onBlocked={reload} />
              </FriendRow>
            ))}
          </View>
        </Section>
      ) : null}

      {invited ? (
        <Section title="Add your friend">
          <AddFriendForm key={invited} invited={invited} onAdded={reload} />
        </Section>
      ) : null}

      <FriendsToday today={today} whole />

      <Section title="Your friends">
        {data.friend.length > 0 ? (
          <View style={{ gap: space.sm }}>
            {data.friend.map((f) => (
              <FriendRow
                key={f.id} friend={f} detail={`${plural(f.found ?? 0, 'can')} found`}
                onPress={() => router.push({ pathname: '/friends/[id]', params: { id: f.id } })}
              />
            ))}
          </View>
        ) : (
          <Text tone="textMuted">Nobody here yet. Send a friend your code, or type in theirs.</Text>
        )}
      </Section>

      <SharingSection />

      <InviteCard code={data.code} onChange={reload} />

      {invited ? null : (
        <Section title="Add a friend">
          <AddFriendForm invited={null} onAdded={reload} />
        </Section>
      )}

      {data.outgoing.length > 0 ? (
        <Section title="Waiting for an answer">
          <View style={{ gap: space.sm }}>
            {data.outgoing.map((f) => (
              <FriendRow key={f.id} friend={f} detail="Hasn't answered yet">
                <Button label="Take back" kind="secondary" disabled={busy !== null} onPress={() => void remove(f, 'Request taken back')} />
                <ReportButton person={f} disabled={busy !== null} onBlocked={reload} />
              </FriendRow>
            ))}
          </View>
        </Section>
      ) : null}

      {data.blocked.length > 0 ? (
        <Section title="Blocked">
          <View style={{ gap: space.sm }}>
            {data.blocked.map((p) => (
              <FriendRow key={p.id} friend={{ ...p, avatar: null }} detail="Can't send you a request">
                <Button label="Unblock" kind="secondary" disabled={busy !== null} onPress={() => void unblock(p)} />
              </FriendRow>
            ))}
          </View>
        </Section>
      ) : null}

      <Text variant="small" tone="textMuted">
        Friends see your name, your picture, the favourite drink you picked and which cans from the catalogue you found. Today&apos;s
        drinks and your stars are only shown when you turn them on above. They never see at what time you drink, your caffeine, what
        you spend, your notes or the drinks you added yourself.
      </Text>
      <Text variant="small" tone="textMuted">
        Names and pictures must not insult, threaten or upset others. Report anyone who does that. We remove such content and can
        close the account.
      </Text>

      <ConfirmDialog
        visible={declining !== null}
        title="Decline this request?"
        message={`${declining ? friendName(declining) : ''} isn't told. They can ask again as long as they have your code. To stop that, choose Report or block.`}
        confirmLabel="Decline"
        onCancel={() => setDeclining(null)}
        onConfirm={() => {
          const friend = declining;
          setDeclining(null);
          if (friend) void remove(friend, 'Request declined');
        }}
      />
    </>
  );
}

import { useState } from 'react';
import { View } from 'react-native';

import { addFriend, FriendsError } from '@/cloud/friends';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { formatFriendCode, parseFriendCode, type AddFriendResult } from '@/domain/friends';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

const SENT: Partial<Record<AddFriendResult, { text: string; detail?: string }>> = {
  requested: { text: 'Request sent', detail: 'You see their cans once they accept' },
  waiting: { text: 'You already asked', detail: "They haven't answered yet" },
  accepted: { text: 'You are friends now' },
  already: { text: 'You are already friends' },
};
const REFUSED: Partial<Record<AddFriendResult, string>> = {
  self: 'That is your own code. Ask your friend for theirs.',
  unknown: 'Nobody has this code. Check it, or ask your friend for a new one.',
  blocked: 'You blocked this person. Unblock them at the bottom of this page first.',
  full: 'One of you has reached the limit of 100 friends and requests.',
};

interface Props {
  /** From a link someone sent. */
  invited: string | null;
  onAdded: () => Promise<void>;
}

export function AddFriendForm({ invited, onAdded }: Props) {
  const { showToast } = useToast();
  const [input, setInput] = useState(invited ? formatFriendCode(invited) : '');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const send = async () => {
    if (busy) return;
    const code = parseFriendCode(input);
    if (!code) {
      setError('A code has 8 letters and numbers, like ABCD-2345');
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      const result = await addFriend(code);
      const sent = SENT[result];
      if (sent) {
        haptics.success();
        setInput('');
        showToast(sent);
        await onAdded();
      } else setError(REFUSED[result] ?? 'Something went wrong. Try again in a moment.');
    } catch (problem) {
      const offline = problem instanceof FriendsError && problem.kind === 'offline';
      setError(offline ? 'No connection. Check your internet and try again.' : 'Something went wrong. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: space.md }}>
      <Field
        label="Your friend's code" placeholder="ABCD-2345" value={input} error={error}
        hint={invited && input ? 'From the link you opened' : undefined}
        onChangeText={(text) => {
          setError(undefined);
          setInput(text);
        }}
        autoCapitalize="characters" autoCorrect={false} autoComplete="off" maxLength={200} returnKeyType="send"
        onSubmitEditing={() => void send()}
      />
      <Button label={busy ? 'Sending…' : 'Send request'} kind={invited ? 'primary' : 'secondary'} icon="person-add-outline" disabled={busy || !input.trim()} onPress={() => void send()} />
    </View>
  );
}

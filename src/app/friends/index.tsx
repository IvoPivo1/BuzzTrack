import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { parseFriendCode } from '@/domain/friends';
import { FriendsList } from '@/features/friends/FriendsList';
import { goBack } from '@/navigation';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';

/** Also opened by the links people send each other: /friends?code=ABCD2345 */
export default function Friends() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { available, account } = useAccount();
  const { preferences, sync } = useAppData();
  const invited = typeof code === 'string' ? parseFriendCode(code) : null;
  // On a new phone the name may still be on its way from the account.
  const nameUnknown = !preferences.displayName && sync.phase === 'syncing';

  return (
    <Screen title="Friends" action={<IconButton icon="close" label="Close" onPress={goBack} />}>
      {!available ? (
        <EmptyState title="Friends aren't available" message="This version of the app has no accounts." />
      ) : !account ? (
        <SignInFirst invited={invited !== null} />
      ) : nameUnknown ? (
        <Text tone="textMuted">Getting your friends…</Text>
      ) : !preferences.displayName ? (
        <NameFirst />
      ) : (
        <FriendsList key={account.id} invited={invited} />
      )}
    </Screen>
  );
}

function SignInFirst({ invited }: { invited: boolean }) {
  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        {invited ? 'A friend invited you' : 'See what your friends find'}
      </Text>
      <Text tone="textMuted">
        Friends see which cans the other has found. You need an account for that
        {invited ? '. After you sign in, you can send your request here.' : ', so that friends can reach you.'}
      </Text>
      <Button label="Create account" onPress={() => router.push({ pathname: '/account', params: { step: 'create' } })} />
      <Button label="Sign in" kind="secondary" onPress={() => router.push({ pathname: '/account', params: { step: 'sign-in' } })} />
    </Card>
  );
}

/** A request without a name can't be told from a stranger's. */
function NameFirst() {
  const { updatePreferences } = useAppData();
  const [name, setName] = useState('');
  const save = () => {
    if (name.trim()) updatePreferences({ displayName: name.trim() });
  };
  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        What do your friends call you?
      </Text>
      <Text tone="textMuted">Your name is how friends recognise your request. You can change it in your profile.</Text>
      <Field label="Your name" value={name} onChangeText={setName} maxLength={24} autoComplete="given-name" returnKeyType="done" onSubmitEditing={save} />
      <Button label="Save name" disabled={!name.trim()} onPress={save} />
    </Card>
  );
}

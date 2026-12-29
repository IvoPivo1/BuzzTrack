import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { FriendsError, suggestDrink } from '@/cloud/friends';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { goBack } from '@/navigation';
import { useAccount } from '@/state/Account';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

/** Asks the developer to put a drink in the catalogue. */
export default function MissingDrink() {
  const params = useLocalSearchParams<{ name?: string }>();
  const { available, account } = useAccount();
  const { showToast } = useToast();
  const [brand, setBrand] = useState('');
  const [name, setName] = useState(params.name?.slice(0, 50) ?? '');
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<{ brand?: string; name?: string; send?: string }>({});
  const [busy, setBusy] = useState(false);

  if (!account) {
    return (
      <Sheet title="Missing a drink?">
        <EmptyState
          title={available ? 'Sign in to tell us' : "This isn't available"}
          message={available ? 'An account keeps spam away. You can still add the drink to your own list without one.' : 'This version of the app has no accounts.'}
          action={available ? { label: 'Create account or sign in', onPress: () => router.push('/account') } : undefined}
        />
      </Sheet>
    );
  }

  const send = async () => {
    if (busy) return;
    const found = {
      ...(brand.trim() ? null : { brand: 'Enter the brand on the can' }),
      ...(name.trim() ? null : { name: 'Enter the name or flavour' }),
    };
    setErrors(found);
    if (found.brand || found.name) return;
    setBusy(true);
    try {
      if ((await suggestDrink({ brand: brand.trim(), name: name.trim(), details: details.trim() })) === 'limit') {
        setErrors({ send: 'That is ten today, thank you. Send the next one tomorrow.' });
        return;
      }
      haptics.success();
      showToast({ text: 'Thanks, we got it', detail: 'New drinks show up in the list by themselves' });
      goBack();
    } catch (problem) {
      const offline = problem instanceof FriendsError && problem.kind === 'offline';
      setErrors({ send: offline ? 'No connection. Check your internet and try again.' : 'Something went wrong. Try again in a moment.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title="Missing a drink?" footer={<Button label={busy ? 'Sending…' : 'Send'} disabled={busy} onPress={() => void send()} />}>
      <Text tone="textMuted">Tell us which one and we look into adding it for everyone. To log it right now, add it to your own drinks.</Text>
      <View style={{ gap: space.lg }}>
        <Field label="Brand" value={brand} onChangeText={setBrand} error={errors.brand} maxLength={40} autoCapitalize="words" />
        <Field label="Name or flavour" value={name} onChangeText={setName} error={errors.name} maxLength={50} autoCapitalize="words" />
        <Field
          label="Anything else" placeholder="Size, caffeine, or the country you found it in" value={details} onChangeText={setDetails}
          multiline maxLength={200}
        />
      </View>
      {errors.send ? (
        <Text tone="danger" accessibilityLiveRegion="polite">
          {errors.send}
        </Text>
      ) : null}
    </Sheet>
  );
}

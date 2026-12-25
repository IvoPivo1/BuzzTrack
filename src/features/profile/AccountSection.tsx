import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Section } from '@/components/ui/Section';
import { Text } from '@/components/ui/Text';
import { plural } from '@/domain/format';
import { useAccount } from '@/state/Account';
import { useAppData, type SyncStatus } from '@/state/AppData';
import { useToast } from '@/state/Toast';
import { brand, onBrand, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

function describe({ phase, waiting, refused }: SyncStatus): { icon: IconName; text: string } {
  const changes = plural(waiting, 'change');
  if (phase === 'syncing') return { icon: 'sync', text: 'Syncing' };
  if (refused > 0) return { icon: 'alert-circle-outline', text: `${changes} couldn't be saved to your account. Still on this phone` };
  if (phase === 'offline') {
    return { icon: 'cloud-offline-outline', text: waiting > 0 ? `No connection. ${changes} will sync later` : 'No connection. Everything is saved on this phone' };
  }
  if (phase === 'failed') return { icon: 'alert-circle-outline', text: "Couldn't sync. Your drinks are safe on this phone" };
  if (waiting > 0) return { icon: 'sync', text: `${changes} waiting to sync` };
  return { icon: 'cloud-done-outline', text: 'Everything is saved to your account' };
}

/** Sign-in prompt, or who is signed in and whether their drinks are safe. */
export function AccountSection() {
  const theme = useTheme();
  const { available, account } = useAccount();
  const { sync, syncNow, leaveAccount } = useAppData();
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  if (!available) return null;

  if (!account) {
    return (
      <Card style={{ backgroundColor: brand.blue, padding: space.xl }}>
        <Text variant="heading" color={onBrand} accessibilityRole="header">
          Keep your drinks safe
        </Text>
        <Text color={onBrand}>With an account, your log and collection survive a lost phone and follow you to a new one.</Text>
        <View style={{ gap: space.sm, marginTop: space.xs }}>
          <Button label="Create account" onPress={() => router.push({ pathname: '/account', params: { step: 'create' } })} />
          <Button
            label="Sign in" kind="secondary"
            onPress={() => router.push({ pathname: '/account', params: { step: 'sign-in' } })}
          />
        </View>
      </Card>
    );
  }

  const leave = async (force: boolean) => {
    setLeaving(true);
    const result = await leaveAccount(force);
    setLeaving(false);
    if (result === 'unsaved') setAsking(true);
    else showToast({ text: 'Signed out', detail: 'Your drinks are safe in your account' });
  };
  const state = describe(sync);

  return (
    <Section title="Account">
      <Card>
        <Text variant="strong" numberOfLines={1}>
          {account.email}
        </Text>
        <View accessible accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name={state.icon} size={20} color={theme.textMuted} />
          <Text variant="small" tone="textMuted" style={{ flex: 1 }}>
            {state.text}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label="Sync now" kind="secondary" style={{ flex: 1 }} disabled={sync.phase === 'syncing' || leaving} onPress={() => void syncNow()} />
          <Button label={leaving ? 'Signing out…' : 'Sign out'} kind="secondary" style={{ flex: 1 }} disabled={leaving} onPress={() => void leave(false)} />
        </View>
      </Card>
      <ConfirmDialog
        visible={asking}
        title="Sign out anyway?"
        message={`${plural(sync.waiting, 'change')} on this phone couldn't be saved to your account. If you sign out now, they are lost.`}
        confirmLabel="Sign out and lose them"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void leave(true);
        }}
      />
    </Section>
  );
}

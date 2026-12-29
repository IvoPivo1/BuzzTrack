import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { APP_NAME } from '@/appName';
import { deleteScans } from '@/cloud/scanner';
import { ProductRow } from '@/components/drinks/ProductRow';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Section } from '@/components/ui/Section';
import { Segmented } from '@/components/ui/Segmented';
import { Text } from '@/components/ui/Text';
import { formatMg } from '@/domain/format';
import { MAX_CAFFEINE_REFERENCE_MG, MIN_CAFFEINE_REFERENCE_MG, type ThemePreference } from '@/domain/types';
import { exportFiles } from '@/domain/exportData';
import { AccountSection } from '@/features/profile/AccountSection';
import { CurrencySection } from '@/features/profile/CurrencySection';
import { FavouriteSection } from '@/features/profile/FavouriteSection';
import { NameBadge } from '@/features/profile/NameBadge';
import { SleepSection } from '@/features/profile/SleepSection';
import { PictureCard } from '@/features/profile/PictureCard';
import { RemindersSection } from '@/features/profile/RemindersSection';
import { shareFile } from '@/features/profile/shareFile';
import { cancelReminders } from '@/features/reminders/reminders';
import { goBack } from '@/navigation';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

const STEP = 25;
const THEMES = [
  { value: 'system', label: 'Same as phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const satisfies readonly { value: ThemePreference; label: string }[];

export default function Profile() {
  const {
    preferences, updatePreferences, entries, customProducts, hasSampleData, loadSampleData, clearSampleData, deleteAllData,
    deleteAccount,
  } = useAppData();
  const { showToast } = useToast();
  const { account } = useAccount();
  const [asking, setAsking] = useState<'data' | 'account' | null>(null);
  const [remindersKey, setRemindersKey] = useState(0);
  const level = preferences.caffeineReferenceMg;

  const hasOwnData = customProducts.length > 0 || entries.some((e) => !e.isSample);

  const exportAs = async (format: 'csv' | 'json') => {
    const file = exportFiles[format]({ entries, customProducts, preferences }, new Date());
    try {
      if ((await shareFile(file)) === 'unavailable') showToast({ text: "This phone can't share files" });
    } catch {
      showToast({ text: "The file couldn't be made", detail: 'Check the free storage on this phone, then try again' });
    }
  };

  const setLevel = (mg: number) => {
    haptics.tap();
    updatePreferences({ caffeineReferenceMg: mg });
  };

  return (
    <Screen title="Profile" action={<IconButton icon="close" label="Close" onPress={goBack} />}>
      <AccountSection />
      {preferences.badge ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Text variant="title" numberOfLines={1} style={{ flexShrink: 1 }}>
            {preferences.displayName || 'You'}
          </Text>
          <NameBadge badge={preferences.badge} />
        </View>
      ) : null}
      <PictureCard avatar={preferences.avatar} onChange={(avatar) => updatePreferences({ avatar })} />
      {/* The key resets the field when another phone or another account changes the name. */}
      <NameField key={preferences.displayName} saved={preferences.displayName} onSave={(displayName) => updatePreferences({ displayName })} />

      <FavouriteSection />

      <Section title="Your caffeine level">
        <Card>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconButton icon="remove" label="Lower" disabled={level <= MIN_CAFFEINE_REFERENCE_MG} onPress={() => setLevel(level - STEP)} />
            <View accessible accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
              <Text variant="figure">{formatMg(level)}</Text>
              <Text variant="small" tone="textMuted">
                a day fills the can on Home
              </Text>
            </View>
            <IconButton icon="add" label="Higher" disabled={level >= MAX_CAFFEINE_REFERENCE_MG} onPress={() => setLevel(level + STEP)} />
          </View>
        </Card>
        <Text variant="small" tone="textMuted">
          This is your own marker, not medical advice. It stops at {formatMg(MAX_CAFFEINE_REFERENCE_MG)} because the European Food
          Safety Authority finds that amount a day no concern for healthy adults. The figure is lower during pregnancy and for
          children and teenagers.
        </Text>
      </Section>

      <SleepSection />
      <CurrencySection />

      <Section title="Appearance">
        <Segmented label="Appearance" options={THEMES} value={preferences.theme} onChange={(theme) => updatePreferences({ theme })} />
      </Section>

      <RemindersSection key={remindersKey} />

      <Section title="Drinks you added">
        <View style={{ gap: space.sm }}>
          {customProducts.length === 0 ? (
            <Text tone="textMuted">Drinks missing from the catalogue go here once you add them.</Text>
          ) : (
            customProducts.map((p) => (
              <ProductRow key={p.id} product={p} onPress={() => router.push({ pathname: '/my-drink', params: { id: p.id } })} />
            ))
          )}
          <Button label="Add a drink" kind="secondary" icon="add" onPress={() => router.push('/my-drink')} />
          <Button label="Tell us about a missing drink" kind="secondary" icon="chatbubble-outline" onPress={() => router.push('/missing-drink')} />
        </View>
      </Section>

      <Section title="Your data">
        <Text tone="textMuted">
          {account
            ? 'Your drinks are on this phone and in your account.'
            : Platform.OS === 'web'
              ? 'Everything is stored in this browser only, and some browsers clear it after a week without a visit. Create an account to keep it.'
              : 'Everything is stored on this phone only. Deleting the app deletes your drinks too.'}
        </Text>
        <View style={{ gap: space.sm }}>
          <Button label="Export for a spreadsheet" kind="secondary" icon="download-outline" disabled={!hasOwnData} onPress={() => void exportAs('csv')} />
          <Button label="Export everything (JSON)" kind="secondary" icon="download-outline" disabled={!hasOwnData} onPress={() => void exportAs('json')} />
          {hasOwnData ? null : (
            <Text variant="small" tone="textMuted">
              You can export once you have logged a drink of your own. Sample drinks are left out.
            </Text>
          )}
          {account ? null : (
            <Button
              label={hasSampleData ? 'Remove sample drinks' : 'Add sample drinks'}
              kind="secondary"
              onPress={() => {
                if (hasSampleData) clearSampleData();
                else loadSampleData();
                showToast({ text: hasSampleData ? 'Sample drinks removed' : 'Sample drinks added' });
              }}
            />
          )}
          <Button label="Delete all my data" kind="danger" onPress={() => setAsking('data')} />
          {account ? <Button label="Delete my account" kind="danger" onPress={() => setAsking('account')} /> : null}
        </View>
      </Section>

      <Section title="Privacy">
        <Text tone="textMuted">No ads, no tracking, and nothing is sold. You can read what is stored, where, and for how long.</Text>
        <Button label={`How ${APP_NAME} uses your data`} kind="secondary" icon="shield-checkmark-outline" onPress={() => router.push('/privacy')} />
      </Section>

      <ConfirmDialog
        visible={asking === 'data'}
        title="Delete all your data?"
        message={`Every drink, every drink you added and your settings will be erased from ${account ? 'your account and all your phones' : 'this phone'}. ${account ? 'Your friends stay. ' : ''}This can't be undone.`}
        confirmLabel="Delete everything"
        onCancel={() => setAsking(null)}
        onConfirm={async () => {
          setAsking(null);
          deleteAllData();
          void cancelReminders();
          setRemindersKey((n) => n + 1);
          haptics.warn();
          const scansGone = account === null || (await deleteScans(account.id));
          showToast(
            scansGone
              ? { text: 'All data deleted' }
              : { text: "What the scanner saw couldn't be deleted", detail: 'Everything else is gone. Try again when you are online' },
          );
        }}
      />
      <ConfirmDialog
        visible={asking === 'account'}
        title="Delete your account?"
        message={`The account ${account?.email ?? ''} and every drink in it will be erased, here and on your other phones. This can't be undone.`}
        confirmLabel="Delete account"
        onCancel={() => setAsking(null)}
        onConfirm={async () => {
          setAsking(null);
          const deleted = await deleteAccount();
          haptics.warn();
          showToast(
            deleted
              ? { text: 'Account deleted' }
              : { text: "Your account couldn't be deleted", detail: 'Check your internet and try again' },
          );
        }}
      />
    </Screen>
  );
}

function NameField({ saved, onSave }: { saved: string; onSave: (name: string) => void }) {
  const [name, setName] = useState(saved);
  return (
    <Field
      label="Your name"
      placeholder="Optional"
      value={name}
      onChangeText={setName}
      onEndEditing={() => onSave(name.trim())}
      onBlur={() => onSave(name.trim())}
      maxLength={24}
      autoComplete="given-name"
    />
  );
}

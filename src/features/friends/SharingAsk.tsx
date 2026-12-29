import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { readJson, writeJson } from '@/data/storage';
import { useAppData } from '@/state/AppData';
import { haptics } from '@/theme/haptics';

/** Per account, on this phone. */
const keyFor = (accountId: string) => `buzztrack/sharing-asked/${accountId}`;

/** Asks someone with friends once whether to share, because sharing is off until they say yes. */
export function SharingAsk({ accountId }: { accountId: string }) {
  const { preferences: { shareToday, shareRatings }, sync, updatePreferences } = useAppData();
  const [asked, setAsked] = useState(true);
  // On every visit, because the question is on Home and on Friends.
  useFocusEffect(
    useCallback(() => {
      let left = false;
      readJson(keyFor(accountId), false).then((value) => !left && setAsked(value), () => undefined);
      return () => {
        left = true;
      };
    }, [accountId]),
  );
  // Another phone may have switched it on already, which shows after the first sync. Later syncs must not hide the question.
  const [synced, setSynced] = useState(false);
  if (sync.phase === 'done' && !synced) setSynced(true);
  if (asked || shareToday || shareRatings || !synced) return null;

  const answer = (share: boolean) => {
    haptics.tap();
    setAsked(true);
    writeJson(keyFor(accountId), true).catch(() => undefined);
    if (share) updatePreferences({ shareToday: true, shareRatings: true });
  };
  return (
    <Card>
      <Text variant="heading" accessibilityRole="header">
        Share with your friends?
      </Text>
      <Text tone="textMuted">
        They see which drinks you had today and your star ratings, and can react. Not the time, your caffeine or what you paid. You can switch it
        off under Friends.
      </Text>
      <Button label="Share with friends" onPress={() => answer(true)} />
      <Button label="Not now" kind="secondary" onPress={() => answer(false)} />
    </Card>
  );
}

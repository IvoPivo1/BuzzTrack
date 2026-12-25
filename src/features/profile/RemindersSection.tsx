import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';

import { APP_NAME } from '@/appName';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Section } from '@/components/ui/Section';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { shiftTime, type ReminderSettings } from '@/domain/reminders';
import { canRemind, loadReminders, remindersAllowed, saveReminders } from '@/features/reminders/reminders';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';

/** Reminders on this phone. Off until someone asks for them. */
export function RemindersSection() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canRemind) return;
    let cancelled = false;
    const refresh = async () => {
      const stored = await loadReminders();
      // Only someone who wants reminders needs to hear that the phone hides them.
      const hidden = (stored.daily || stored.wrapped) && !(await remindersAllowed());
      if (cancelled) return;
      setSettings(stored);
      setBlocked((was) => hidden || (was && !(stored.daily || stored.wrapped)));
    };
    const run = () => void refresh().catch(() => undefined);
    run();
    // They may come back from the phone's settings.
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && run());
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);

  if (!canRemind || !settings) return null;

  const change = async (patch: Partial<ReminderSettings>) => {
    if (busy) return;
    const next = { ...settings, ...patch };
    haptics.tap();
    setBusy(true);
    setSettings(next);
    try {
      const saved = (await saveReminders(next)) === 'saved';
      setBlocked(!saved);
      if (!saved) setSettings(settings);
    } catch {
      setSettings(settings);
      showToast({ text: "The reminder couldn't be saved", detail: 'Try again in a moment' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Reminders">
      <Card>
        <SwitchRow
          label="Keep my log up to date" hint="Once a day, at a time you choose" value={settings.daily}
          onChange={(daily) => void change({ daily })}
        />
        {settings.daily ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconButton icon="remove" label="Half an hour earlier" disabled={busy} onPress={() => void change({ dailyTime: shiftTime(settings.dailyTime, -30) })} />
            <Text variant="figure" accessibilityLiveRegion="polite">
              {settings.dailyTime}
            </Text>
            <IconButton icon="add" label="Half an hour later" disabled={busy} onPress={() => void change({ dailyTime: shiftTime(settings.dailyTime, 30) })} />
          </View>
        ) : null}
        <SwitchRow
          label="My yearly Wrapped" hint="On New Year's Day, when the year is complete" value={settings.wrapped}
          onChange={(wrapped) => void change({ wrapped })}
        />
        {blocked ? (
          <>
            <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
              Notifications from {APP_NAME} are turned off on this phone.
            </Text>
            <Button label="Open phone settings" kind="secondary" onPress={() => void Linking.openSettings()} />
          </>
        ) : null}
      </Card>
      <Text variant="small" tone="textMuted">
        Reminders belong to this phone and may arrive a few minutes late.
      </Text>
    </Section>
  );
}

import { View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { IconButton } from '@/components/ui/IconButton';
import { Section } from '@/components/ui/Section';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { Text } from '@/components/ui/Text';
import { shiftTime } from '@/domain/reminders';
import { SLEEP_HOURS } from '@/domain/sleep';
import { DEFAULT_PREFERENCES } from '@/domain/types';
import { useAppData } from '@/state/AppData';
import { haptics } from '@/theme/haptics';

/** When someone goes to bed, for the warning on a late drink. */
export function SleepSection() {
  const { preferences: { bedtime }, updatePreferences } = useAppData();
  const change = (next: string | null) => {
    haptics.tap();
    updatePreferences({ bedtime: next });
  };
  return (
    <Section title="Sleep">
      <Card>
        <SwitchRow
          label="Warn me about late drinks" hint={`When caffeine is less than ${SLEEP_HOURS} hours from bedtime`} value={bedtime !== null}
          onChange={(on) => change(on ? DEFAULT_PREFERENCES.bedtime : null)}
        />
        {bedtime ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <IconButton icon="remove" label="Bedtime half an hour earlier" onPress={() => change(shiftTime(bedtime, -30))} />
            <View accessible accessibilityLiveRegion="polite" style={{ alignItems: 'center' }}>
              <Text variant="figure">{bedtime}</Text>
              <Text variant="small" tone="textMuted">
                your bedtime
              </Text>
            </View>
            <IconButton icon="add" label="Bedtime half an hour later" onPress={() => change(shiftTime(bedtime, 30))} />
          </View>
        ) : null}
      </Card>
      <Text variant="small" tone="textMuted">
        People react differently to caffeine, so this is a hint and not medical advice.
      </Text>
    </Section>
  );
}

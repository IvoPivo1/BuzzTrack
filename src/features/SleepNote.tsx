import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Said once, before a late drink is logged. It informs and never stops anyone. */
export function SleepNote({ bedtime }: { bedtime: string }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLiveRegion="polite" style={[styles.note, { backgroundColor: theme.surface }]}>
      <Icon name="moon" size={24} color={theme.accent} />
      <View style={{ flex: 1 }}>
        <Text variant="strong">This one may keep you awake</Text>
        <Text variant="small" tone="textMuted">
          It&apos;s close to your bedtime, {bedtime}. You can change that in your profile.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.card, padding: space.lg },
});

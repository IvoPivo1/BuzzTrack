import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { monthLabel } from '@/domain/dates';
import { brand, radius, space } from '@/theme/tokens';

import { PURPLE } from './theme';

/** Points at the recap of the month that just ended. */
export function MonthReady({ month }: { month: string }) {
  const name = monthLabel(month, false);
  return (
    <Tappable
      hitSlop={0} accessibilityLabel={`Your ${name} mini Wrapped is ready. Play`}
      onPress={() => router.push({ pathname: '/wrapped/[year]', params: { year: month } })} style={styles.card}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text variant="heading" color="#FFFFFF">
          Your {name} is ready
        </Text>
        <Text variant="small" color="#FFFFFF">
          A mini Wrapped of last month
        </Text>
      </View>
      <Icon name="play-circle" size={40} color={brand.lime} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: PURPLE, borderRadius: radius.card, padding: space.lg },
});

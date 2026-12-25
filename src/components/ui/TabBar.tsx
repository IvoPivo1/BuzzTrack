import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAccount } from '@/state/Account';
import { haptics } from '@/theme/haptics';
import { brand, onBrand, radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Icon, type IconName } from './Icon';
import { Tappable } from './Tappable';
import { Text } from './Text';

const TABS: Record<string, { label: string; icon: IconName; active: IconName }> = {
  index: { label: 'Home', icon: 'home-outline', active: 'home' },
  history: { label: 'History', icon: 'calendar-outline', active: 'calendar' },
  collection: { label: 'Collection', icon: 'grid-outline', active: 'grid' },
  statistics: { label: 'Statistics', icon: 'stats-chart-outline', active: 'stats-chart' },
};

/** Four tabs around the main action. The centre button opens a flow, so it is not a tab itself. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // The scanner runs on the server, so a build without one logs from the list.
  const { available: canScan } = useAccount();

  const tabs = state.routes.map((route, index) => {
    const tab = TABS[route.name];
    if (!tab) return null;
    const focused = state.index === index;
    const color = focused ? theme.accent : theme.textMuted;
    return (
      <Tappable
        key={route.key}
        hitSlop={0}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={tab.label}
        onPress={() => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            haptics.tap();
            navigateToTab(route.key);
          }
        }}
        style={styles.tab}>
        <Icon name={focused ? tab.active : tab.icon} color={color} />
        <Text variant="label" maxFontSizeMultiplier={1.1} numberOfLines={1} color={color} style={styles.label}>
          {tab.label}
        </Text>
      </Tappable>
    );
  });

  return (
    <View style={[styles.bar, { backgroundColor: theme.surface, borderTopColor: theme.line, paddingBottom: insets.bottom }]}>
      <View style={styles.row}>
        {tabs.slice(0, 2)}
        <View style={styles.tab}>
          <Tappable
            accessibilityLabel={canScan ? 'Scan a drink' : 'Log a drink'}
            onPress={() => {
              haptics.tap();
              router.push(canScan ? '/scan' : '/log');
            }}
            style={[styles.action, { borderColor: theme.surface }]}>
            <Icon name={canScan ? 'scan' : 'add'} size={canScan ? 30 : 34} color={onBrand} />
          </Tappable>
        </View>
        {tabs.slice(2)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: StyleSheet.hairlineWidth },
  row: { flexDirection: 'row', height: 64, width: '100%', maxWidth: 560, alignSelf: 'center', paddingHorizontal: 4 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 12, lineHeight: 15 },
  action: {
    width: 74, height: 74, borderRadius: radius.pill, borderWidth: 6, backgroundColor: brand.lime,
    alignItems: 'center', justifyContent: 'center', marginTop: -34,
  },
});

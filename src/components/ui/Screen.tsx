import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gutter, maxContentWidth, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

interface Props {
  title?: string;
  action?: ReactNode;
  /** Set on tab screens, which sit behind the floating tab bar. */
  tabbed?: boolean;
  children: ReactNode;
}

export const TAB_BAR_SPACE = 104;

/** Scrolling page with a title, safe areas and a readable maximum width. */
export function Screen({ title, action, tabbed, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{
        paddingTop: insets.top + space.lg,
        paddingBottom: insets.bottom + (tabbed ? TAB_BAR_SPACE : space.xxl),
        paddingHorizontal: gutter,
      }}>
      <View style={{ width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', gap: space.xl }}>
        {title ? <ScreenTitle title={title} action={action} /> : null}
        {children}
      </View>
    </ScrollView>
  );
}

export function ScreenTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, gap: space.md }}>
      <Text variant="title" accessibilityRole="header" style={{ flexShrink: 1 }}>
        {title}
      </Text>
      {action}
    </View>
  );
}

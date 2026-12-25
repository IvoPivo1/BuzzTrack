import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gutter, maxContentWidth, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { goBack } from '@/navigation';

import { IconButton } from './IconButton';
import { Text } from './Text';

interface Props {
  title: string;
  children: ReactNode;
  /** Stays above the keyboard at the bottom of the sheet. */
  footer?: ReactNode;
  /** False when the content brings its own list. */
  scroll?: boolean;
}

/** Frame for modal routes: title, close button, content and an optional fixed footer. */
export function Sheet({ title, children, footer, scroll = true }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  // iOS presents modals below the status bar, so only other platforms need the inset.
  const top = Platform.OS === 'ios' ? space.lg : insets.top + space.md;
  const width = { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' } as const;
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 56 : 0}
      style={{ flex: 1, backgroundColor: theme.background }}>
      <View style={[width, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: top, paddingBottom: space.md, paddingHorizontal: gutter, gap: space.md }]}>
        <Text variant="title" accessibilityRole="header" numberOfLines={1} style={{ flexShrink: 1 }}>
          {title}
        </Text>
        <IconButton icon="close" label="Close" onPress={goBack} />
      </View>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: space.xl + (footer ? 0 : insets.bottom) }}>
          <View style={[width, { gap: space.xl }]}>{children}</View>
        </ScrollView>
      ) : (
        <View style={[width, { flex: 1 }]}>{children}</View>
      )}
      {footer ? (
        <View style={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: insets.bottom + space.md, borderTopWidth: 1, borderTopColor: theme.line }}>
          <View style={width}>{footer}</View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

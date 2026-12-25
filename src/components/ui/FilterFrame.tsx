import type { ReactNode } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gutter, maxContentWidth, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { IconButton } from './IconButton';
import { Text } from './Text';

interface Props {
  title: string;
  /** Says what the filter will show, such as "Show 12 drinks". */
  applyLabel: string;
  onApply: () => void;
  onReset: () => void;
  onClose: () => void;
  children: ReactNode;
}

/** Page for choosing filters. Mount it only while it is open. */
export function FilterFrame({ title, applyLabel, onApply, onReset, onClose, children }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.background }}>
        <View style={[styles.header, styles.width, { paddingTop: Platform.OS === 'ios' ? space.lg : insets.top + space.md }]}>
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <IconButton icon="close" label="Close" onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ paddingHorizontal: gutter, paddingBottom: space.xl }}>
          <View style={[styles.width, { gap: space.xl }]}>{children}</View>
        </ScrollView>
        <View style={{ borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: insets.bottom + space.md }}>
          <View style={[styles.width, styles.footer]}>
            <Button label="Reset" kind="secondary" onPress={onReset} />
            <Button label={applyLabel} onPress={onApply} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  width: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: gutter, paddingBottom: space.md },
  footer: { flexDirection: 'row', gap: space.sm },
});

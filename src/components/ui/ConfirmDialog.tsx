import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { Text } from './Text';

interface Props {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** `danger` by default, for things that can't be undone. */
  kind?: 'primary' | 'danger';
  /** Choices between the message and the buttons. */
  children?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ visible, title, message, confirmLabel, cancelLabel = 'Cancel', kind = 'danger', children, onConfirm, onCancel }: Props) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.center}>
        <Pressable accessibilityLabel="Close" onPress={onCancel} style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim }]} />
        <View accessibilityViewIsModal style={[styles.box, { backgroundColor: theme.surface }]}>
          <Text variant="heading" accessibilityRole="header">
            {title}
          </Text>
          <Text tone="textMuted">{message}</Text>
          {children}
          <View style={styles.actions}>
            <Button label={confirmLabel} kind={kind} onPress={onConfirm} />
            <Button label={cancelLabel} kind="secondary" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: space.xl },
  box: { borderRadius: radius.card, padding: space.xl, gap: space.md, width: '100%', maxWidth: 420, alignSelf: 'center' },
  actions: { gap: space.sm, marginTop: space.sm },
});

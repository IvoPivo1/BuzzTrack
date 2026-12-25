import type { ReactNode } from 'react';
import { View } from 'react-native';

import { space } from '@/theme/tokens';

import { Button } from './Button';
import { Text } from './Text';

interface Props {
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
  picture?: ReactNode;
}

export function EmptyState({ title, message, action, picture }: Props) {
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl, paddingHorizontal: space.lg }}>
      {picture}
      <Text variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </Text>
      <Text tone="textMuted" style={{ textAlign: 'center', maxWidth: 320 }}>
        {message}
      </Text>
      {action ? <Button label={action.label} onPress={action.onPress} style={{ marginTop: space.sm }} /> : null}
    </View>
  );
}

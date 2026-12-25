import type { ReactNode } from 'react';
import { View } from 'react-native';

import { space } from '@/theme/tokens';

import { Tappable } from './Tappable';
import { Text } from './Text';

interface Props {
  title: string;
  action?: { label: string; onPress: () => void };
  children: ReactNode;
}

export function Section({ title, action, children }: Props) {
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md }}>
        <Text variant="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>
          {title}
        </Text>
        {action ? (
          <Tappable onPress={action.onPress} hitSlop={12}>
            <Text variant="label" tone="accent">
              {action.label}
            </Text>
          </Tappable>
        ) : null}
      </View>
      {children}
    </View>
  );
}

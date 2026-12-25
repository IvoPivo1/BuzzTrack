import type { PropsWithChildren } from 'react';
import { ScrollView } from 'react-native';

import { gutter, space } from '@/theme/tokens';

/** Chips that scroll sideways and bleed to the screen edges. */
export function ChipRow({ children, inset = gutter }: PropsWithChildren<{ inset?: number }>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={{ marginHorizontal: -inset, flexGrow: 0 }}
      contentContainerStyle={{ gap: space.sm, paddingHorizontal: inset, paddingVertical: 2 }}>
      {children}
    </ScrollView>
  );
}

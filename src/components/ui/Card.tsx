import { View, type ViewProps } from 'react-native';

import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

export function Card({ style, ...rest }: ViewProps) {
  const theme = useTheme();
  return (
    <View {...rest} style={[{ backgroundColor: theme.surface, borderRadius: radius.card, padding: space.lg, gap: space.md }, style]} />
  );
}

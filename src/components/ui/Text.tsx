import { Text as NativeText, type TextProps } from 'react-native';

import { type, type Palette, type TypeVariant } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface Props extends TextProps {
  variant?: TypeVariant;
  tone?: keyof Pick<Palette, 'text' | 'textMuted' | 'accent' | 'danger'>;
  /** Fixed colour, for text on a brand-coloured field. */
  color?: string;
}

export function Text({ variant = 'body', tone = 'text', color, style, ...rest }: Props) {
  const theme = useTheme();
  // Large display type is already big; capping its scaling keeps layouts whole.
  const maxScale = variant === 'hero' ? 1.1 : variant === 'figure' || variant === 'title' ? 1.3 : 1.6;
  return (
    <NativeText maxFontSizeMultiplier={maxScale} {...rest} style={[type[variant], { color: color ?? theme[tone] }, style]} />
  );
}

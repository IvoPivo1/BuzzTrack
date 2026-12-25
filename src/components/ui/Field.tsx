import type { ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { fonts, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

interface Props extends TextInputProps {
  label: string;
  unit?: string;
  error?: string;
  hint?: string;
  trailing?: ReactNode;
}

export function Field({ label, unit, error, hint, trailing, style, ...input }: Props) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      <Text variant="label">{label}</Text>
      <View style={[styles.box, { backgroundColor: theme.sunken, borderColor: error ? theme.danger : 'transparent' }]}>
        <TextInput
          accessibilityLabel={unit ? `${label} in ${unit}` : label}
          placeholderTextColor={theme.textMuted}
          selectionColor={theme.accent}
          maxFontSizeMultiplier={1.4}
          {...input}
          style={[styles.input, { color: theme.text }, style]}
        />
        {unit ? <Text tone="textMuted">{unit}</Text> : null}
        {trailing}
      </View>
      {error || hint ? (
        <Text variant="small" tone={error ? 'danger' : 'textMuted'} accessibilityLiveRegion={error ? 'polite' : 'none'}>
          {error ?? hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  box: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 52,
    borderRadius: radius.control, borderWidth: 2, paddingHorizontal: space.md,
  },
  input: { flex: 1, minWidth: 0, fontFamily: fonts.medium, fontSize: 17, paddingVertical: space.md, outlineWidth: 0 },
});

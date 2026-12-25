import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { brand, onBrand, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Icon, type IconName } from './Icon';
import { Tappable } from './Tappable';
import { Text } from './Text';

interface Props {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'danger';
  icon?: IconName;
  disabled?: boolean;
  /** Replaces the colours of `kind`, for buttons on a field in a drink's own colour. */
  colors?: { back: string; front: string };
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, colors: own, style }: Props) {
  const theme = useTheme();
  const colors = own ?? {
    primary: { back: brand.lime, front: onBrand },
    secondary: { back: theme.sunken, front: theme.text },
    danger: { back: theme.sunken, front: theme.danger },
  }[kind];
  return (
    <Tappable
      // Without this, screen readers would also read the icon's glyph.
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      style={[styles.button, { backgroundColor: colors.back }, style]}>
      <View style={styles.row}>
        {icon ? <Icon name={icon} size={20} color={colors.front} /> : null}
        <Text variant="strong" color={colors.front}>
          {label}
        </Text>
      </View>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 54, borderRadius: radius.pill, paddingHorizontal: space.xl, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
});

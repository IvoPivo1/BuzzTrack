import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/useTheme';

import { Icon, type IconName } from './Icon';
import { Tappable } from './Tappable';

interface Props {
  icon: IconName;
  /** Read by screen readers; required because the icon has no text. */
  label: string;
  onPress: () => void;
  background?: string;
  color?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon, label, onPress, background, color, disabled, style }: Props) {
  const theme = useTheme();
  return (
    <Tappable
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={[styles.button, { backgroundColor: background ?? theme.sunken }, style]}>
      <Icon name={icon} color={color ?? theme.text} />
    </Tappable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

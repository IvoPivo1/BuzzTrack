import { Switch, View } from 'react-native';

import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

interface Props {
  label: string;
  hint: string;
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}

export function SwitchRow({ label, hint, value, disabled, onChange }: Props) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 48 }}>
      <View style={{ flex: 1 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text variant="strong">{label}</Text>
        <Text variant="small" tone="textMuted">
          {hint}
        </Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: theme.line, true: theme.mark }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={theme.line}
      />
    </View>
  );
}

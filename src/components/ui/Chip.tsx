import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { haptics } from '@/theme/haptics';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Tappable } from './Tappable';
import { Text } from './Text';

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function Chip({ label, selected, onPress, style }: Props) {
  const theme = useTheme();
  return (
    <Tappable
      accessibilityState={{ selected }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={[styles.chip, { backgroundColor: selected ? theme.text : theme.sunken }, style]}>
      <Text variant="label" color={selected ? theme.background : theme.text}>
        {label}
      </Text>
    </Tappable>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 38, justifyContent: 'center', borderRadius: radius.pill, paddingHorizontal: space.lg },
});

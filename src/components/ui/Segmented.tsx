import { StyleSheet, View } from 'react-native';

import { haptics } from '@/theme/haptics';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Tappable } from './Tappable';
import { Text } from './Text';

interface Props<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}

export function Segmented<T extends string>({ options, value, onChange, label }: Props<T>) {
  const theme = useTheme();
  return (
    <View accessibilityLabel={label} style={[styles.track, { backgroundColor: theme.sunken }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Tappable
            key={o.value}
            hitSlop={0}
            accessibilityState={{ selected }}
            onPress={() => {
              haptics.tap();
              onChange(o.value);
            }}
            style={[styles.item, selected && { backgroundColor: theme.text }]}>
            <Text variant="label" numberOfLines={1} maxFontSizeMultiplier={1.2} color={selected ? theme.background : theme.text}>
              {o.label}
            </Text>
          </Tappable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', borderRadius: radius.pill, padding: 4 },
  item: { flex: 1, minHeight: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});

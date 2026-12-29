import { View } from 'react-native';

import { haptics } from '@/theme/haptics';
import { brand } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Icon } from './Icon';
import { Tappable } from './Tappable';

const ALL = [1, 2, 3, 4, 5] as const;
const said = (n: number) => `${n} ${n === 1 ? 'star' : 'stars'}`;

/** Someone's stars, to look at. */
export function Stars({ value, size = 16 }: { value: number; size?: number }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`${said(value)} of 5`} style={{ flexDirection: 'row', gap: 2 }}>
      {ALL.map((n) => (
        <Icon key={n} name={n <= value ? 'star' : 'star-outline'} size={size} color={n <= value ? brand.orange : theme.textMuted} />
      ))}
    </View>
  );
}

/** Tapping the star that is already the last one takes the rating back. */
export function StarPicker({ value, onChange }: { value: number | null; onChange: (value: number | null) => void }) {
  const theme = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', maxWidth: 280 }}>
      {ALL.map((n) => {
        const on = n <= (value ?? 0);
        return (
          <Tappable
            key={n} hitSlop={0} accessibilityLabel={n === value ? `${said(n)}, take back` : said(n)} accessibilityState={{ selected: n === value }}
            onPress={() => {
              haptics.tap();
              onChange(n === value ? null : n);
            }}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={on ? 'star' : 'star-outline'} size={34} color={on ? brand.orange : theme.textMuted} />
          </Tappable>
        );
      })}
    </View>
  );
}

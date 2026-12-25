import { StyleSheet, View } from 'react-native';

import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Text } from './Text';

/** Label on the left, value on the right. Used in lists of figures. */
export function StatRow({ label, value, detail, last }: { label: string; value: string; detail?: string; last?: boolean }) {
  const theme = useTheme();
  return (
    <View accessible style={[styles.row, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.line }]}>
      <Text tone="textMuted" style={styles.label}>
        {label}
      </Text>
      <View style={styles.value}>
        <Text variant="strong" style={styles.right}>
          {value}
        </Text>
        {detail ? (
          <Text variant="small" tone="textMuted" style={styles.right}>
            {detail}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md, paddingVertical: space.md },
  label: { flexShrink: 1 },
  value: { flexShrink: 1, maxWidth: '62%' },
  right: { textAlign: 'right' },
});

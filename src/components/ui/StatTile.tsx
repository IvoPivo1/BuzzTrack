import { useWindowDimensions, View } from 'react-native';

import { space } from '@/theme/tokens';

import { Card } from './Card';
import { Text } from './Text';

/** One headline figure with its label. */
export function StatTile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  const narrow = useWindowDimensions().width < 375;
  return (
    <Card accessible style={{ flex: 1, flexBasis: '45%', gap: space.xs }}>
      <Text variant="label" tone="textMuted">
        {label}
      </Text>
      <Text variant={narrow ? 'heading' : 'title'} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {detail ? (
        <View>
          <Text variant="small" tone="textMuted">
            {detail}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

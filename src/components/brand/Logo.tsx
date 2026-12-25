import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui/Text';

import { MARK_BOLT, MARK_BOX, MARK_CAN } from './mark';

interface MarkProps {
  size: number;
  color: string;
  /** Colour of the bolt: usually the field behind the mark. */
  bolt: string;
}

export function LogoMark({ size, color, bolt }: MarkProps) {
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`} accessible={false}>
      <Path d={MARK_CAN} fill={color} />
      <Path d={MARK_BOLT} fill={bolt} />
    </Svg>
  );
}

/** Mark and wordmark side by side, for navigation headers. */
export function Logo({ color, bolt }: Omit<MarkProps, 'size'>) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel="BuzzTrack" style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <LogoMark size={36} color={color} bolt={bolt} />
      <Text variant="heading" color={color} style={{ fontSize: 18 }}>
        BuzzTrack
      </Text>
    </View>
  );
}

import { Image } from 'expo-image';
import { View } from 'react-native';

import { Icon } from '@/components/ui/Icon';

interface Props {
  uri: string | null;
  size: number;
  background: string;
  color: string;
}

/** Someone's picture, or a person icon without one. Whatever surrounds it carries the label. */
export function Avatar({ uri, size, background, color }: Props) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: background }}>
      {uri ? <Image source={{ uri }} style={{ width: size, height: size }} accessible={false} /> : <Icon name="person" size={size / 2} color={color} />}
    </View>
  );
}

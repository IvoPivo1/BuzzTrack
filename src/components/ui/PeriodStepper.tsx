import { View } from 'react-native';

import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

import { IconButton } from './IconButton';
import { Text } from './Text';

interface Props {
  title: string;
  /** undefined at the end of what there is to see. */
  onEarlier: (() => void) | undefined;
  onLater: (() => void) | undefined;
}

/** Steps through weeks, months or years. */
export function PeriodStepper({ title, onEarlier, onLater }: Props) {
  const go = (move: (() => void) | undefined) => () => {
    haptics.tap();
    move?.();
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
      <IconButton icon="chevron-back" label="Earlier" disabled={!onEarlier} onPress={go(onEarlier)} />
      <Text variant="heading" accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={{ flexShrink: 1, textAlign: 'center' }}>
        {title}
      </Text>
      <IconButton icon="chevron-forward" label="Later" disabled={!onLater} onPress={go(onLater)} />
    </View>
  );
}

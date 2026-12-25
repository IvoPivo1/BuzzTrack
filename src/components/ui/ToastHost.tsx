import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '@/state/Toast';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Tappable } from './Tappable';
import { Text } from './Text';

export function ToastHost() {
  const { toast, hideToast } = useToast();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + 96 }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInDown.duration(220).reduceMotion(ReduceMotion.System)}
        exiting={FadeOutDown.duration(160).reduceMotion(ReduceMotion.System)}
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: theme.text }]}>
        <View style={{ flex: 1 }}>
          <Text variant="label" color={theme.background}>
            {toast.text}
          </Text>
          {toast.detail ? (
            <Text variant="small" color={theme.background} style={{ opacity: 0.8 }}>
              {toast.detail}
            </Text>
          ) : null}
        </View>
        {toast.action ? (
          <Tappable
            hitSlop={12}
            onPress={() => {
              toast.action?.onPress();
              hideToast();
            }}
            style={styles.action}>
            <Text variant="strong" color={theme.background} style={{ textDecorationLine: 'underline' }}>
              {toast.action.label}
            </Text>
          </Tappable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: space.lg, right: space.lg, alignItems: 'center' },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: space.lg, width: '100%', maxWidth: 460,
    borderRadius: radius.control, paddingHorizontal: space.lg, paddingVertical: space.md,
  },
  action: { minHeight: 32, justifyContent: 'center' },
});

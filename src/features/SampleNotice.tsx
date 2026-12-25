import { useState } from 'react';
import { View } from 'react-native';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { useAppData } from '@/state/AppData';
import { radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Shown while invented drinks are in the log, so nobody mistakes them for their own. */
export function SampleNotice() {
  const theme = useTheme();
  const { hasSampleData, clearSampleData } = useAppData();
  const [asking, setAsking] = useState(false);
  if (!hasSampleData) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: theme.sunken, borderRadius: radius.control, paddingHorizontal: space.lg, paddingVertical: space.md }}>
      <Text variant="small" style={{ flex: 1 }}>
        These are sample drinks, so you can look around.
      </Text>
      <Tappable hitSlop={14} onPress={() => setAsking(true)}>
        <Text variant="label" tone="accent">
          Start fresh
        </Text>
      </Tappable>
      <ConfirmDialog
        visible={asking}
        title="Remove the sample drinks?"
        message="Drinks you logged yourself stay. You can bring the samples back from your profile."
        confirmLabel="Remove samples"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          clearSampleData();
        }}
      />
    </View>
  );
}

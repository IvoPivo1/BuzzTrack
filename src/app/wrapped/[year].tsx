import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { EmptyState } from '@/components/ui/EmptyState';
import { createSampleEntries } from '@/data/sampleEntries';
import { loggedYears } from '@/domain/compare';
import { buildWrapped } from '@/domain/wrapped';
import { WrappedPlayer } from '@/features/wrapped/WrappedPlayer';
import { goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { useTheme } from '@/theme/useTheme';

export default function WrappedYear() {
  const { year, sample } = useLocalSearchParams<{ year: string; sample?: string }>();
  const { entries, catalogue } = useAppData();
  const today = useToday();
  const theme = useTheme();
  const log = useMemo(
    () => (sample ? createSampleEntries(catalogue, today, '23:59') : entries),
    [sample, catalogue, today, entries],
  );
  const wrapped = useMemo(() => buildWrapped(log, catalogue, year, today), [log, catalogue, year, today]);

  if (!wrapped) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.background }}>
        <EmptyState
          title={`Not enough drinks in ${year}`}
          message="There are too few to tell a story about the year."
          action={{ label: 'Go back', onPress: goBack }}
        />
      </View>
    );
  }
  return <WrappedPlayer wrapped={wrapped} catalogue={catalogue} comparable={loggedYears(entries).length > 1} />;
}

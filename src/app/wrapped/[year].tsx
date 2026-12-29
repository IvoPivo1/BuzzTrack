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

/** The recap of a year, or of a month when `year` is written like 2026-12. */
export default function WrappedPeriod() {
  const { year: period, sample } = useLocalSearchParams<{ year: string; sample?: string }>();
  const { entries, priced, catalogue, preferences } = useAppData();
  // The sample's prices are Swedish.
  const currency = sample ? 'SEK' : preferences.currency;
  const today = useToday();
  const theme = useTheme();
  const log = useMemo(
    () => (sample ? createSampleEntries(catalogue, today, '23:59') : priced),
    [sample, catalogue, today, priced],
  );
  const wrapped = useMemo(() => buildWrapped(log, catalogue, period, today, currency), [log, catalogue, period, today, currency]);

  if (!wrapped) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: theme.background }}>
        <EmptyState
          title="Not enough drinks"
          message="There are too few to tell a story about that time."
          action={{ label: 'Go back', onPress: goBack }}
        />
      </View>
    );
  }
  return <WrappedPlayer wrapped={wrapped} catalogue={catalogue} comparable={wrapped.kind === 'year' && loggedYears(entries).length > 1} />;
}

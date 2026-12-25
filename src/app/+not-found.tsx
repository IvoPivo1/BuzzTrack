import { router } from 'expo-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';

export default function NotFound() {
  return (
    <Screen>
      <EmptyState
        title="This page doesn't exist"
        message="The link may be old or mistyped."
        action={{ label: 'Go home', onPress: () => router.replace('/') }}
      />
    </Screen>
  );
}

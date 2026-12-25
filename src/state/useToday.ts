import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { toDateKey } from '@/domain/dates';

/** Today's date key. Refreshes at midnight and when the app returns to the foreground. */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()));
  useEffect(() => {
    const refresh = () => setToday(toDateKey(new Date()));
    const timer = setInterval(refresh, 30_000);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return today;
}

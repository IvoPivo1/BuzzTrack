import { router } from 'expo-router';
import { useEffect } from 'react';

import { onReminderTap } from './reminders';

/** Opens the screen a tapped reminder is about. */
export function ReminderLinks() {
  useEffect(() => {
    onReminderTap((route) => router.push(route === '/wrapped' ? '/wrapped' : '/log')).catch(() => undefined);
  }, []);
  return null;
}

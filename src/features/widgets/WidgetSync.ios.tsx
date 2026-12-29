import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';

import { widgetMoments } from '@/domain/widget';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';

/** Expo Go has no widgets, and loading them there would stop the app. */
const available = requireOptionalNativeModule('ExpoWidgets') !== null;

/** Keeps the widgets on the Home and Lock Screen in step with the log, also after signing out. */
export function WidgetSync() {
  const { entries, status } = useAppData();
  const today = useToday();

  useEffect(() => {
    if (!available || status !== 'ready') return;
    // Loaded here, not at the top, because of Expo Go. A widget that is behind must never stop the app.
    import('./widgets')
      .then(({ showOnWidgets }) => showOnWidgets(widgetMoments(entries, new Date())))
      .catch((error) => console.warn('The widgets were not updated', error));
  }, [entries, status, today]);

  return null;
}

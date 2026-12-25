import { router } from 'expo-router';

/** Closes every open sheet, back to the tab the user came from. */
export function closeSheets() {
  if (router.canDismiss()) router.dismissAll();
  else router.replace('/');
}

/** Closes the current screen, or goes home when it was opened from a link and has no history. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

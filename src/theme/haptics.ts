import * as Haptics from 'expo-haptics';

// Haptics are a garnish: an unsupported device must never break the action.
const ignore = () => undefined;

export const haptics = {
  tap: () => void Haptics.selectionAsync().catch(ignore),
  success: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore),
  warn: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore),
};

import { Share } from 'react-native';

/** Opens the phone's share sheet. */
export async function shareInvite(text: string): Promise<'shared' | 'copied' | 'closed'> {
  const { action } = await Share.share({ message: text });
  return action === Share.dismissedAction ? 'closed' : 'shared';
}

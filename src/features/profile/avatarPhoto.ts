import * as ImagePicker from 'expo-image-picker';

import { toJpeg } from '@/features/photos/toJpeg';

const SIDE = 240;
/** The database refuses more. A picture of this size is normally far below it. */
export const MAX_AVATAR_CHARS = 60_000;

/** Lets the person choose a photo and makes it a small square. null when they changed their mind. */
export async function pickAvatar(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1, 1] });
  if (result.canceled) return null;
  // The phone's own editor may return a photo that isn't quite square, and a browser has no editor.
  const { base64 } = await toJpeg(result.assets[0], { square: SIDE }, 0.7);
  const avatar = `data:image/jpeg;base64,${base64}`;
  if (avatar.length > MAX_AVATAR_CHARS) throw new Error('The photo is too large');
  return avatar;
}

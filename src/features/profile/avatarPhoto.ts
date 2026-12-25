import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const SIDE = 240;
/** The database refuses more. A picture of this size is normally far below it. */
export const MAX_AVATAR_CHARS = 60_000;

/** Lets the person choose a photo and makes it a small square. null when they changed their mind. */
export async function pickAvatar(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1, 1] });
  if (result.canceled) return null;
  const { uri, width, height } = result.assets[0];
  const side = Math.min(width, height);
  const context = ImageManipulator.manipulate(uri);
  // The phone's own editor may return a photo that isn't quite square, and a browser has no editor.
  context.crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side });
  context.resize({ width: SIDE, height: SIDE });
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  if (!base64) throw new Error('The photo could not be read');
  const avatar = `data:image/jpeg;base64,${base64.replace(/^data:[^,]*,/, '')}`;
  if (avatar.length > MAX_AVATAR_CHARS) throw new Error('The photo is too large');
  return avatar;
}

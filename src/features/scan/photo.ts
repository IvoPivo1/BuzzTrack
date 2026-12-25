import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface Photo {
  uri: string;
  base64: string;
}

/** Enough to read the small print on a can, small enough to send on a slow connection. */
const LONGEST_SIDE = 1280;

/** Shrinks a photo for sending. Saving it again also leaves out where it was taken. */
export async function preparePhoto(source: { uri: string; width: number; height: number }): Promise<Photo> {
  const context = ImageManipulator.manipulate(source.uri);
  if (Math.max(source.width, source.height) > LONGEST_SIDE) {
    context.resize(source.width >= source.height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
  }
  const image = await context.renderAsync();
  const { uri, base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.75, base64: true });
  if (!base64) throw new Error('The photo could not be read');
  // The web returns a data URL in some browsers.
  return { uri, base64: base64.replace(/^data:[^,]*,/, '') };
}

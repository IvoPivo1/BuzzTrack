import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export interface PhotoSource {
  uri: string;
  width: number;
  height: number;
}

/** `fit` limits the longest side and never enlarges. `square` cuts out the middle. Both in pixels. */
export type PhotoSize = { fit: number } | { square: number };

export interface Jpeg {
  uri: string;
  /** Without the "data:" part in front. */
  base64: string;
}

/** Makes a small JPEG of a photo. Saving it again also leaves out where it was taken. */
export async function toJpeg({ uri: source, width, height }: PhotoSource, size: PhotoSize, compress: number): Promise<Jpeg> {
  const context = ImageManipulator.manipulate(source);
  if ('square' in size) {
    const side = Math.min(width, height);
    context.crop({ originX: Math.floor((width - side) / 2), originY: Math.floor((height - side) / 2), width: side, height: side });
    context.resize({ width: size.square, height: size.square });
  } else if (Math.max(width, height) > size.fit) {
    context.resize(width >= height ? { width: size.fit } : { height: size.fit });
  }
  const image = await context.renderAsync();
  const { uri, base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress, base64: true });
  if (!base64) throw new Error('The photo could not be read');
  return { uri, base64 };
}

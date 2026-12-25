import type { Jpeg, PhotoSize, PhotoSource } from './toJpeg';

/**
 * Draws the photo at its final size in one step. expo-image-manipulator first copies it at full
 * size, and photos from newer iPhones can be larger than a canvas may be in Safari.
 */
export async function toJpeg({ uri: source }: PhotoSource, size: PhotoSize, compress: number): Promise<Jpeg> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context || !width || !height) throw new Error('The photo could not be read');
  if ('square' in size) {
    const side = Math.min(width, height);
    canvas.width = canvas.height = size.square;
    context.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, size.square, size.square);
  } else {
    const scale = Math.min(1, size.fit / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
  }
  const uri = canvas.toDataURL('image/jpeg', compress);
  return { uri, base64: uri.slice(uri.indexOf(',') + 1) };
}

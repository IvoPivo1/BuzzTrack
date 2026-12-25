import { toJpeg, type Jpeg, type PhotoSource } from '@/features/photos/toJpeg';

export type Photo = Jpeg;

/** Enough to read the small print on a can, small enough to send on a slow connection. */
const LONGEST_SIDE = 1280;

/** Shrinks a photo for sending. */
export const preparePhoto = (source: PhotoSource): Promise<Photo> => toJpeg(source, { fit: LONGEST_SIDE }, 0.75);

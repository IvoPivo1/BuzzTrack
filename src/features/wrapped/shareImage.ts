import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import type { RefObject } from 'react';
import { PixelRatio, Platform } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import type { PosterView } from './Poster';

/** The usual size of a phone story. */
const WIDTH = 1080;
const HEIGHT = 1920;

export const canExport = true;

/** view-shot takes the size in points on iOS and in pixels on Android. */
const points = (pixels: number) => (Platform.OS === 'ios' ? pixels / PixelRatio.get() : pixels);

const capture = (poster: RefObject<PosterView | null>) =>
  captureRef(poster, { format: 'png', result: 'tmpfile', width: points(WIDTH), height: points(HEIGHT) });

const asFile = (path: string) => (path.startsWith('file://') ? path : `file://${path}`);

/** Opens the phone's own share sheet. Resolves when it closes, whether or not something was shared. */
export async function sharePoster(poster: RefObject<PosterView | null>, title: string): Promise<'done' | 'unavailable'> {
  if (!(await isAvailableAsync())) return 'unavailable';
  await shareAsync(asFile(await capture(poster)), { mimeType: 'image/png', UTI: 'public.png', dialogTitle: title });
  return 'done';
}

/** Adding a picture needs no permission from Android 11. iPhones and older Androids ask once. */
const needsPermission = Platform.OS === 'ios' || (Platform.OS === 'android' && Number(Platform.Version) < 30);

/** Puts the picture among the phone's photos. Only ever adds, never reads. */
export async function savePoster(poster: RefObject<PosterView | null>): Promise<'saved' | 'denied'> {
  if (needsPermission) {
    const { granted } = await requestPermissionsAsync(true);
    if (!granted) return 'denied';
  }
  await Asset.create(asFile(await capture(poster)));
  return 'saved';
}

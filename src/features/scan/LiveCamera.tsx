import { CameraView, useCameraPermissions } from 'expo-camera';
import { useImperativeHandle, useRef, type Ref } from 'react';
import { Linking, StyleSheet } from 'react-native';

import type { PhotoSource } from '@/features/photos/toJpeg';

export interface LiveCameraRef {
  takePicture: () => Promise<PhotoSource>;
}

export interface LiveCameraProps {
  ref: Ref<LiveCameraRef>;
  torch: boolean;
  /** `canLight` is false when the light can't be switched on from here. */
  onReady: (canLight: boolean) => void;
  onError: () => void;
}

export interface CameraAccess {
  /** null while the phone hasn't answered yet, which takes a frame or two. */
  state: 'granted' | 'ask' | 'blocked' | null;
  ask: () => Promise<unknown>;
  /** null where the app can't open the settings itself. */
  openSettings: (() => Promise<void>) | null;
}

export function useCameraAccess(): CameraAccess {
  const [permission, ask] = useCameraPermissions();
  const state = !permission ? null : permission.granted ? 'granted' : permission.canAskAgain ? 'ask' : 'blocked';
  return { state, ask, openSettings: Linking.openSettings };
}

/** The live picture from the back camera, filling its parent. */
export function LiveCamera({ ref, torch, onReady, onError }: LiveCameraProps) {
  const camera = useRef<CameraView>(null);
  useImperativeHandle(ref, () => ({
    takePicture: async () => {
      if (!camera.current) throw new Error('The camera is not ready');
      return camera.current.takePictureAsync({ quality: 0.8 });
    },
  }), []);
  return (
    <CameraView
      ref={camera} style={StyleSheet.absoluteFill} facing="back" enableTorch={torch}
      onCameraReady={() => onReady(true)} onMountError={onError}
    />
  );
}

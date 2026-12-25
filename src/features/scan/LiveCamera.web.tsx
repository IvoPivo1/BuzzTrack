import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';

import type { CameraAccess, LiveCameraProps } from './LiveCamera';

/**
 * Browsers give 640 by 480 unless asked for more, too little to read a can. expo-camera doesn't
 * ask, so the browser version opens the camera itself.
 */
const openCamera = () =>
  navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  });

const stop = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

/** Safari answers "ask" even after a yes, so a yes is remembered until the page closes. */
let allowed = false;

async function currentState(): Promise<CameraAccess['state']> {
  // Browsers inside other apps often have no camera at all.
  if (!navigator.mediaDevices?.getUserMedia) return 'blocked';
  if (allowed) return 'granted';
  try {
    const { state } = await navigator.permissions.query({ name: 'camera' });
    return state === 'granted' ? 'granted' : state === 'denied' ? 'blocked' : 'ask';
  } catch {
    // Not every browser can tell.
    return 'ask';
  }
}

export function useCameraAccess(): CameraAccess {
  const [state, setState] = useState<CameraAccess['state']>(null);
  useEffect(() => {
    let cancelled = false;
    void currentState().then((now) => {
      if (!cancelled) setState(now);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const ask = async () => {
    try {
      stop(await openCamera());
      allowed = true;
      setState('granted');
    } catch (error) {
      // Closing the question is not a no. The browser asks again next time.
      const now = await currentState();
      const refused = error instanceof DOMException && error.name === 'NotAllowedError';
      setState(refused && now === 'ask' ? 'ask' : 'blocked');
    }
  };
  return { state, ask, openSettings: null };
}

export function LiveCamera({ ref, torch, onReady, onError }: LiveCameraProps) {
  const video = useRef<HTMLVideoElement>(null);
  const track = useRef<MediaStreamTrack | null>(null);
  const failed = useEffectEvent(onError);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    openCamera().then(
      (opened) => {
        if (cancelled || !video.current) {
          stop(opened);
          return;
        }
        stream = opened;
        track.current = opened.getVideoTracks()[0];
        video.current.srcObject = opened;
      },
      () => {
        if (!cancelled) failed();
      },
    );
    return () => {
      cancelled = true;
      track.current = null;
      if (stream) stop(stream);
    };
  }, []);

  useEffect(() => {
    // `torch` is missing from the DOM types. Only some browsers on Android have it.
    track.current?.applyConstraints({ advanced: [{ torch } as MediaTrackConstraintSet] }).catch(() => undefined);
  }, [torch]);

  useImperativeHandle(ref, () => ({
    takePicture: async () => {
      const { current: source } = video;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!source?.videoWidth || !context) throw new Error('The camera is not ready');
      canvas.width = source.videoWidth;
      canvas.height = source.videoHeight;
      context.drawImage(source, 0, 0);
      return { uri: canvas.toDataURL('image/jpeg', 0.9), width: canvas.width, height: canvas.height };
    },
  }), []);

  return (
    <video
      ref={video} autoPlay muted playsInline
      onLoadedData={() => {
        const abilities = track.current?.getCapabilities?.() as (MediaTrackCapabilities & { torch?: boolean }) | undefined;
        onReady(abilities?.torch === true);
      }}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
    />
  );
}

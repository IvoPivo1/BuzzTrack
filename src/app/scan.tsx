import * as ImagePicker from 'expo-image-picker';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { APP_NAME } from '@/appName';
import { scanDrink, type ScanProblem } from '@/cloud/scanner';
import { ProductRow } from '@/components/drinks/ProductRow';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { matchScan, seenName, type ScanResult } from '@/domain/scan';
import type { Product } from '@/domain/types';
import type { PhotoSource } from '@/features/photos/toJpeg';
import { useCameraAccess } from '@/features/scan/LiveCamera';
import { preparePhoto, type Photo } from '@/features/scan/photo';
import { Viewfinder } from '@/features/scan/Viewfinder';
import { goBack } from '@/navigation';
import { useAccount } from '@/state/Account';
import { useAppData } from '@/state/AppData';
import { haptics } from '@/theme/haptics';
import { space } from '@/theme/tokens';

type Problem = ScanProblem | 'no_drink' | 'bad_photo' | 'no_camera';

type Step =
  | { kind: 'aim' }
  | { kind: 'reading'; uri: string | null }
  /** `photo` is kept so that a lost connection doesn't cost the user their picture. */
  | { kind: 'problem'; problem: Problem; photo?: Photo }
  /** A drink, but not one we have. */
  | { kind: 'unknown'; scan: ScanResult; others: Product[] };

const PROBLEMS: Record<Problem, { title: string; message: string; retry?: 'same' | 'new' | 'library' | 'sign-in' }> = {
  offline: { title: 'No connection', message: 'Scanning needs the internet. Your list of drinks works without it.', retry: 'same' },
  failed: { title: "That didn't work", message: "The scanner couldn't finish. Try once more, or pick your drink from the list.", retry: 'same' },
  signed_out: { title: 'Sign in again', message: 'Your sign-in has expired. Your drinks are still on this phone.', retry: 'sign-in' },
  daily_limit: { title: "That's all scans for today", message: 'You can scan again tomorrow. Until then, pick your drinks from the list.' },
  busy: { title: 'The scanner is full today', message: 'Too many people are scanning. It opens again tomorrow. Until then, pick your drinks from the list.' },
  not_set_up: { title: "The scanner isn't switched on yet", message: 'It still has to be connected to its AI service. Pick your drink from the list for now.' },
  no_drink: { title: 'No can found', message: 'Turn the front of the can to the camera, move closer and avoid glare.', retry: 'new' },
  bad_photo: { title: "That photo couldn't be opened", message: 'Take a new one, or choose another photo.', retry: 'new' },
  no_camera: { title: "The camera didn't start", message: 'Another app may be using it. You can also choose a photo of the can.', retry: 'library' },
};

const openList = () => router.push('/log');

/** Photograph a can, let the AI read it, then hand over to the confirmation screen. */
export default function Scan() {
  const { account } = useAccount();
  const { products } = useAppData();
  const focused = useIsFocused();
  const camera = useCameraAccess();
  const [step, setStep] = useState<Step>({ kind: 'aim' });
  const running = useRef<AbortController | null>(null);

  useEffect(() => () => running.current?.abort(), []);

  const read = async (prepare: () => Promise<Photo>, preview: string | null) => {
    running.current?.abort();
    const run = new AbortController();
    running.current = run;
    setStep({ kind: 'reading', uri: preview });
    let photo: Photo;
    try {
      photo = await prepare();
    } catch {
      if (!run.signal.aborted) setStep({ kind: 'problem', problem: 'bad_photo' });
      return;
    }
    if (run.signal.aborted) return;
    setStep({ kind: 'reading', uri: photo.uri });
    const answer = await scanDrink(photo.base64, run.signal);
    if (run.signal.aborted) return;
    if (!answer.ok || !answer.scan.isDrink) {
      haptics.warn();
      setStep({ kind: 'problem', problem: answer.ok ? 'no_drink' : answer.problem, photo });
      return;
    }
    const { scan } = answer;
    const { best, sure, others } = matchScan(scan, products);
    haptics.success();
    if (!best) {
      setStep({ kind: 'unknown', scan, others });
      return;
    }
    router.push({
      pathname: '/log/[productId]',
      params: {
        productId: best.id,
        scan: scan.scanId,
        // A size judged by eye is too uncertain to replace the catalogue's.
        volume: scan.volumeRead && scan.volumeMl ? String(scan.volumeMl) : undefined,
        others: others.map((p) => p.id).join(','),
        sure: sure ? '1' : '0',
      },
    });
    // Closing the confirmation leads back to a camera that is ready for another try.
    setStep({ kind: 'aim' });
  };

  const readSource = (source: PhotoSource) => void read(() => preparePhoto(source), source.uri);

  const openLibrary = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images' }).catch(() => null);
    if (!result) setStep({ kind: 'problem', problem: 'bad_photo' });
    else if (!result.canceled) readSource(result.assets[0]);
  };

  if (!account) {
    return (
      <Sheet title="Scan a drink">
        <EmptyState
          title="Scanning needs an account"
          message="Each scan costs a little to run, so it's for people who are signed in. Logging from the list always works without one."
          action={{ label: 'Create account', onPress: () => router.push({ pathname: '/account', params: { step: 'create' } }) }}
        />
        <View style={{ gap: space.sm }}>
          <Button label="Sign in" kind="secondary" onPress={() => router.push({ pathname: '/account', params: { step: 'sign-in' } })} />
          <Button label="Pick from the list" kind="secondary" icon="list" onPress={openList} />
        </View>
      </Sheet>
    );
  }

  if (step.kind === 'unknown') {
    const { scan, others } = step;
    const name = seenName(scan);
    const add = () =>
      router.push({
        pathname: '/my-drink',
        params: {
          log: '1', scan: scan.scanId, brand: scan.brand, name: scan.name, flavour: scan.flavour,
          volume: scan.volumeMl ? String(scan.volumeMl) : undefined,
        },
      });
    return (
      <Sheet title={name || 'New drink'}>
        <EmptyState
          title="Not in the catalogue yet"
          message="Add it once and it stays in your list. We fill in what the camera could read. You add the caffeine from the can."
          action={{ label: 'Add this drink', onPress: add }}
        />
        {others.length > 0 ? (
          <Section title="Or is it one of these?">
            <View style={{ gap: space.sm }}>
              {others.map((p) => (
                <ProductRow
                  key={p.id}
                  product={p}
                  onPress={() => router.push({ pathname: '/log/[productId]', params: { productId: p.id, scan: scan.scanId, sure: '1' } })}
                />
              ))}
            </View>
          </Section>
        ) : null}
        <View style={{ gap: space.sm }}>
          <Button
            label="Search the list" kind="secondary" icon="search"
            onPress={() => router.push({ pathname: '/log', params: { scan: scan.scanId, query: scan.brand } })}
          />
          <Button label="Scan again" kind="secondary" icon="camera-outline" onPress={() => setStep({ kind: 'aim' })} />
        </View>
      </Sheet>
    );
  }

  if (step.kind === 'problem') {
    const { problem, photo } = step;
    const { title, message, retry } = PROBLEMS[problem];
    const action =
      retry === 'same' && photo ? { label: 'Try again', onPress: () => void read(async () => photo, photo.uri) }
      : retry === 'sign-in' ? { label: 'Sign in', onPress: () => router.push({ pathname: '/account', params: { step: 'sign-in' } }) }
      : retry === 'library' ? { label: 'Choose a photo', onPress: () => void openLibrary() }
      : retry ? { label: 'Take a new photo', onPress: () => setStep({ kind: 'aim' }) }
      : { label: 'Pick from the list', onPress: openList };
    return (
      <Sheet title="Scan a drink">
        <EmptyState title={title} message={message} action={action} />
        {retry ? (
          <View style={{ gap: space.sm }}>
            {retry === 'new' ? null : (
              <Button label="Take a new photo" kind="secondary" icon="camera-outline" onPress={() => setStep({ kind: 'aim' })} />
            )}
            <Button label="Pick from the list" kind="secondary" icon="list" onPress={openList} />
            {problem === 'no_drink' || problem === 'bad_photo' ? (
              <Button
                label="Add a drink yourself" kind="secondary" icon="create-outline"
                onPress={() => router.push({ pathname: '/my-drink', params: { log: '1' } })}
              />
            ) : null}
          </View>
        ) : null}
      </Sheet>
    );
  }

  // Still asking the phone. It answers within a frame or two.
  if (!camera.state) return <View style={{ flex: 1 }} />;

  if (camera.state !== 'granted' && step.kind === 'aim') {
    const { openSettings } = camera;
    return (
      <Sheet title="Scan a drink">
        <EmptyState
          title="Point, tap, logged"
          message={
            camera.state === 'ask'
              ? `${APP_NAME} uses the camera to recognise your can. The photo goes to OpenAI for that and is not kept by ${APP_NAME}.`
              : openSettings
                ? `The camera is switched off for ${APP_NAME}. You can turn it on in your phone settings.`
                : `This browser doesn't let ${APP_NAME} use the camera. Take or choose a photo of your can instead. To use the camera here, open ${APP_NAME} in Safari or Chrome and allow it.`
          }
          action={
            camera.state === 'ask' ? { label: 'Use the camera', onPress: () => void camera.ask() }
            : openSettings ? { label: 'Open settings', onPress: () => void openSettings() }
            : { label: 'Take or choose a photo', onPress: () => void openLibrary() }
          }
        />
        <View style={{ gap: space.sm }}>
          {camera.state === 'blocked' && !openSettings ? null : (
            <Button label="Choose a photo" kind="secondary" icon="images-outline" onPress={() => void openLibrary()} />
          )}
          <Button label="Pick from the list" kind="secondary" icon="list" onPress={openList} />
        </View>
      </Sheet>
    );
  }

  return (
    <Viewfinder
      active={focused}
      reading={step.kind === 'reading'}
      photoUri={step.kind === 'reading' ? step.uri : null}
      onPhoto={readSource}
      onCameraError={() => setStep({ kind: 'problem', problem: 'no_camera' })}
      onLibrary={() => void openLibrary()}
      onList={openList}
      onClose={() => {
        if (step.kind === 'reading') {
          running.current?.abort();
          setStep({ kind: 'aim' });
        } else goBack();
      }}
    />
  );
}

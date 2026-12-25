import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { APP_NAME } from '@/appName';
import { IconButton } from '@/components/ui/IconButton';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import type { PhotoSource } from '@/features/photos/toJpeg';
import { haptics } from '@/theme/haptics';
import { brand, gutter, radius, space } from '@/theme/tokens';

import { LiveCamera, type LiveCameraRef } from './LiveCamera';
import { ScanFrame } from './ScanFrame';

interface Props {
  /** False while another screen covers this one, which must release the camera. */
  active: boolean;
  /** The photo being read. Shown instead of the live picture. */
  photoUri: string | null;
  reading: boolean;
  onPhoto: (photo: PhotoSource) => void;
  onCameraError: () => void;
  onLibrary: () => void;
  onList: () => void;
  onClose: () => void;
}

const GLASS = 'rgba(21,21,31,0.62)';

export function Viewfinder({ active, photoUri, reading, onPhoto, onCameraError, onLibrary, onList, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const camera = useRef<LiveCameraRef>(null);
  const [ready, setReady] = useState(false);
  const [canLight, setCanLight] = useState(true);
  const [torch, setTorch] = useState(false);
  const [taking, setTaking] = useState(false);

  const take = async () => {
    if (!camera.current || taking) return;
    setTaking(true);
    haptics.tap();
    try {
      onPhoto(await camera.current.takePicture());
    } catch {
      onCameraError();
    } finally {
      setTaking(false);
    }
  };

  const busy = reading || taking;
  return (
    <View style={styles.fill}>
      {photoUri ? <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}
      {active && !photoUri ? (
        <LiveCamera
          ref={camera}
          torch={torch}
          onReady={(light) => {
            setReady(true);
            setCanLight(light);
          }}
          onError={onCameraError}
        />
      ) : null}

      <View style={[styles.layer, { paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.row}>
          <IconButton icon="close" label={reading ? 'Cancel' : 'Close'} background={GLASS} color={brand.mist} onPress={onClose} />
          {reading || !canLight ? null : (
            <IconButton
              icon={torch ? 'flash' : 'flash-off'}
              label={torch ? 'Turn light off' : 'Turn light on'}
              background={torch ? brand.lime : GLASS}
              color={torch ? brand.night : brand.mist}
              onPress={() => setTorch(!torch)}
            />
          )}
        </View>

        <View style={styles.middle}>
          <ScanFrame height={Math.min(height * 0.5, 460)} reading={reading} />
        </View>

        <View style={{ gap: space.lg, alignItems: 'center' }}>
          <View style={styles.hint} accessible accessibilityLiveRegion="polite">
            <Text variant="strong" color={brand.mist} style={styles.centre}>
              {reading ? 'Reading your can…' : 'Fit the front of the can in the outline'}
            </Text>
            <Text variant="small" color={brand.mist} style={styles.centre}>
              Your photo goes to OpenAI to recognise the drink. {APP_NAME} doesn&apos;t keep it.
            </Text>
          </View>
          <View style={[styles.row, styles.controls, reading ? styles.hidden : null]} pointerEvents={reading ? 'none' : 'auto'}>
            <Side icon="images-outline" label="Photos" hint="Choose a photo of a can" onPress={onLibrary} />
            <Tappable
              accessibilityLabel="Take photo"
              disabled={!ready || busy}
              onPress={() => void take()}
              style={styles.shutter}>
              <View style={styles.shutterCore} />
            </Tappable>
            <Side icon="list" label="List" hint="Pick a drink without the camera" onPress={onList} />
          </View>
        </View>
      </View>
    </View>
  );
}

function Side({ icon, label, hint, onPress }: { icon: 'images-outline' | 'list'; label: string; hint: string; onPress: () => void }) {
  return (
    <View style={styles.side}>
      <IconButton icon={icon} label={hint} background={GLASS} color={brand.mist} onPress={onPress} />
      <Text variant="small" color={brand.mist} accessible={false} style={styles.shadow}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: brand.night },
  layer: { flex: 1, paddingHorizontal: gutter },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hint: { backgroundColor: GLASS, borderRadius: radius.card, paddingVertical: space.md, paddingHorizontal: space.lg, gap: 2, maxWidth: 420 },
  centre: { textAlign: 'center' },
  controls: { width: '100%', maxWidth: 360 },
  hidden: { opacity: 0 },
  side: { width: 72, alignItems: 'center', gap: space.xs },
  shadow: { textShadowColor: brand.night, textShadowRadius: 6 },
  shutter: {
    width: 82, height: 82, borderRadius: 41, borderWidth: 5, borderColor: brand.mist, alignItems: 'center', justifyContent: 'center',
  },
  shutterCore: { width: 62, height: 62, borderRadius: 31, backgroundColor: brand.lime },
});

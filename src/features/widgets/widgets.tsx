import { AccessoryWidgetBackground, HStack, Image, Spacer, Text, VStack, ZStack } from '@expo/ui/swift-ui';
import {
  accessibilityElement, accessibilityLabel, background, containerBackground, font, foregroundStyle, frame, lineLimit, minimumScaleFactor,
  padding, widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

import type { TodayWidgetProps, WidgetMoment } from '@/domain/widget';

/*
 * iOS runs these functions outside the app, as text. So each must stand on its own: no constants or helpers from
 * this file, only its arguments and components of @expo/ui. The names must match the widgets in app.json.
 */

function Today(props: TodayWidgetProps, environment: WidgetEnvironment) {
  'widget';
  if (environment.widgetFamily === 'accessoryInline') return <Text modifiers={[containerBackground('#00000000', 'widget')]}>{props.line}</Text>;

  if (environment.widgetFamily === 'accessoryCircular') {
    return (
      <ZStack modifiers={[containerBackground('#00000000', 'widget'), accessibilityElement('ignore'), accessibilityLabel(props.line)]}>
        <AccessoryWidgetBackground />
        <VStack spacing={0}>
          <Image systemName="bolt.fill" size={12} />
          <Text modifiers={[font({ size: 24, weight: 'heavy', design: 'rounded' }), minimumScaleFactor(0.6), lineLimit(1)]}>{props.drinks}</Text>
        </VStack>
      </ZStack>
    );
  }

  if (environment.widgetFamily === 'accessoryRectangular') {
    return (
      <HStack spacing={8} modifiers={[containerBackground('#00000000', 'widget'), accessibilityElement('ignore'), accessibilityLabel(props.line)]}>
        <Image systemName="bolt.fill" size={22} />
        <VStack alignment="leading" spacing={0}>
          <Text modifiers={[font({ size: 17, weight: 'bold', design: 'rounded' }), lineLimit(1), minimumScaleFactor(0.7)]}>
            {`${props.drinks} ${props.unit} today`}
          </Text>
          <Text modifiers={[font({ size: 14, design: 'rounded' }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.caffeine}</Text>
        </VStack>
        <Spacer />
      </HStack>
    );
  }

  // Next to the bed (StandBy) and in tinted Home Screens iOS takes the lime away, and night on black can't be read.
  const bare = (environment as { showsContainerBackground?: boolean }).showsContainerBackground === false;
  const ink = foregroundStyle(bare ? '#F7F7FA' : '#15151F');
  // Before iOS 17 a widget draws its own background and margins.
  const field = environment.widgetContentMargins
    ? [frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'leading' }), containerBackground('#C6F36A', 'widget')]
    : [padding({ all: 16 }), frame({ maxWidth: 9999, maxHeight: 9999, alignment: 'leading' }), background('#C6F36A')];
  return (
    <VStack alignment="leading" spacing={0} modifiers={[...field, accessibilityElement('ignore'), accessibilityLabel(`Today: ${props.line}`)]}>
      <HStack spacing={4}>
        <Image systemName="bolt.fill" size={14} modifiers={[ink]} />
        <Text modifiers={[font({ size: 14, weight: 'semibold', design: 'rounded' }), ink]}>Today</Text>
      </HStack>
      <Spacer />
      <Text modifiers={[font({ size: 52, weight: 'black', design: 'rounded' }), ink, lineLimit(1), minimumScaleFactor(0.6)]}>{props.drinks}</Text>
      <Text modifiers={[font({ size: 15, weight: 'bold', design: 'rounded' }), ink]}>{props.unit}</Text>
      <Text modifiers={[font({ size: 14, design: 'rounded' }), ink, lineLimit(1), minimumScaleFactor(0.7)]}>{props.caffeine}</Text>
    </VStack>
  );
}

/** A button for the Lock Screen that opens the scanner. */
function Scan() {
  'widget';
  return (
    <ZStack
      modifiers={[containerBackground('#00000000', 'widget'), widgetURL('buzzotek://scan'), accessibilityElement('ignore'), accessibilityLabel('Scan a can')]}>
      <AccessoryWidgetBackground />
      <Image systemName="camera.viewfinder" size={26} />
    </ZStack>
  );
}

const NOTHING: TodayWidgetProps = { drinks: '0', unit: 'drinks', caffeine: '0 mg caffeine', line: '0 drinks, 0 mg' };

const today = createWidget('TodayWidget', Today, NOTHING);
// iOS shows a widget after the app has handed it over once. Its content never changes.
createWidget('ScanWidget', Scan).updateSnapshot({});

export const showOnWidgets = (moments: WidgetMoment[]) => today.updateTimeline(moments);

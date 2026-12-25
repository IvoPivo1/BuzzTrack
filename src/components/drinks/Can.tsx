import { Image } from 'expo-image';
import { memo, useId } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import type { ProductSnapshot } from '@/domain/types';
import { fonts } from '@/theme/tokens';

import { CAN_BODY, CAN_HEIGHT, CAN_WIDTH, inkOn } from './canShape';
import { CanPatternArt } from './CanPatternArt';

interface Props {
  product: Pick<ProductSnapshot, 'art' | 'code' | 'imageUrl'>;
  height: number;
}

/**
 * The product picture. Uses the licensed photo when the catalogue has one, and
 * our own illustrated can otherwise. Decorative: the name is always next to it.
 */
export const Can = memo(function Can({ product, height }: Props) {
  const clip = `can${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const width = (height * CAN_WIDTH) / CAN_HEIGHT;

  if (product.imageUrl) {
    return <Image source={product.imageUrl} style={{ width, height }} contentFit="contain" transition={150} accessible={false} />;
  }
  const { art, code } = product;
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${CAN_WIDTH} ${CAN_HEIGHT}`} accessible={false}>
      <Defs>
        <ClipPath id={clip}>
          <Path d={CAN_BODY} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clip})`}>
        <Rect width={100} height={216} fill={art.base} />
        <CanPatternArt art={art} />
        {/* Label band keeps the code readable on every pattern. */}
        <Rect x={0} y={78} width={100} height={50} fill={art.base} />
        <Rect x={10} y={20} width={9} height={190} fill="#FFFFFF" opacity={0.28} />
        <Rect x={80} y={0} width={20} height={216} fill="#000000" opacity={0.13} />
        <Rect x={0} y={200} width={100} height={16} fill="#C5C8D3" />
      </G>
      <SvgText x={50} y={115} fontSize={36} fontFamily={fonts.display} textAnchor="middle" fill={inkOn(art.base)}>
        {code}
      </SvgText>
      <Ellipse cx={50} cy={13} rx={33} ry={6.5} fill="#D9DCE6" />
      <Ellipse cx={50} cy={13} rx={27} ry={4.4} fill="#A9ADBC" />
      <Rect x={41} y={9.5} width={18} height={4.5} rx={2.2} fill="#E9EBF2" />
    </Svg>
  );
});

/** The outline of a can that is still to be found. */
export const LockedCan = memo(function LockedCan({ height, fill, ink }: { height: number; fill: string; ink: string }) {
  return (
    <Svg width={(height * CAN_WIDTH) / CAN_HEIGHT} height={height} viewBox={`0 0 ${CAN_WIDTH} ${CAN_HEIGHT}`} accessible={false}>
      <Path d={CAN_BODY} fill={fill} />
      <Ellipse cx={50} cy={13} rx={33} ry={6.5} fill={fill} />
      <SvgText x={50} y={131} fontSize={64} fontFamily={fonts.display} textAnchor="middle" fill={ink}>
        ?
      </SvgText>
    </Svg>
  );
});

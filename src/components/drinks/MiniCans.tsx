import { memo } from 'react';
import Svg, { G, Path } from 'react-native-svg';

import type { CanArt } from '@/domain/types';

import { CAN_BODY, CAN_HEIGHT, CAN_WIDTH } from './canShape';

/** The lower half of the can, in its second colour. */
const LOWER = 'M4 124L96 104V183C96 196 86 198 84 206Q50 213 16 206C14 198 4 196 4 183Z';
const LID = 'M17 13C17 4 83 4 83 13C83 21 17 21 17 13Z';

interface Props {
  /** null draws the outline of a can that is still to be found. */
  cans: readonly (CanArt | null)[];
  /** Width of one can. */
  size: number;
  gap: number;
  outline?: string;
}

/** A row of simplified cans in one drawing, for showing many at once. Decorative. */
export const MiniCanRow = memo(function MiniCanRow({ cans, size, gap, outline = '#38384A' }: Props) {
  const scale = size / CAN_WIDTH;
  return (
    <Svg width={cans.length * (size + gap) - gap} height={CAN_HEIGHT * scale} accessible={false}>
      {cans.map((art, i) => (
        <G key={i} transform={`translate(${i * (size + gap)} 0) scale(${scale})`}>
          <Path d={CAN_BODY} fill={art ? art.base : outline} />
          {art ? <Path d={LOWER} fill={art.accent} /> : null}
          <Path d={LID} fill={art ? '#D9DCE6' : outline} />
        </G>
      ))}
    </Svg>
  );
});

export interface Shelf {
  columns: number;
  size: number;
  gap: number;
  rowHeight: number;
}

/** The largest cans that let `count` of them fit in a box. */
export function shelve(count: number, width: number, height: number, maxSize: number): Shelf {
  let best: Shelf = { columns: 1, size: 0, gap: 0, rowHeight: 0 };
  for (let columns = 1; columns <= Math.max(1, count); columns++) {
    const gapShare = 0.16;
    const rows = Math.ceil(count / columns);
    const rowShare = CAN_HEIGHT / CAN_WIDTH + gapShare;
    const size = Math.min(maxSize, width / (columns + gapShare * (columns - 1)), height / (rows * rowShare));
    if (size > best.size) best = { columns, size, gap: size * gapShare, rowHeight: size * rowShare };
  }
  return best;
}

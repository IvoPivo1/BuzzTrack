/** Geometry shared by every illustrated can. Drawn in a 100 × 216 box. */
export const CAN_WIDTH = 100;
export const CAN_HEIGHT = 216;
export const CAN_BODY =
  'M17 13C17 22 4 25 4 38V183C4 196 14 198 16 206Q50 213 84 206C86 198 96 196 96 183V38C96 25 83 22 83 13Z';

/** Real cans differ mostly in scale, not in shape. */
export function canScale(volumeMl: number): number {
  if (volumeMl <= 250) return 0.8;
  return volumeMl <= 400 ? 0.9 : 1;
}

/** Black or white, whichever reads better on the given hex colour. */
export function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#15151F' : '#FFFFFF';
}

const chroma = (hex: string) => {
  const parts = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return Math.max(...parts) - Math.min(...parts);
};

/** The more colourful of a can's two colours. A black can with green marks gives green. */
export const signatureColour = ({ base, accent }: { base: string; accent: string }) =>
  chroma(accent) > chroma(base) ? accent : base;

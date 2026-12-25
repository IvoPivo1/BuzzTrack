import { inkOn, signatureColour } from '@/components/drinks/canShape';
import type { SlideId, Wrapped } from '@/domain/wrapped';
import { brand, fonts, onBrand } from '@/theme/tokens';

/** Brand purple, a step darker so that white text on it is easy to read. */
export const PURPLE = '#7443EC';
const WHITE = '#FFFFFF';

export interface SlideColors {
  field: string;
  ink: string;
}

/** Every slide is one flat colour. Neighbours always differ, because the next one pours in over the last. */
export function colorsOf(id: SlideId, w: Wrapped): SlideColors {
  switch (id) {
    case 'intro':
    case 'brand':
      return { field: brand.lime, ink: onBrand };
    case 'drinks':
    case 'month':
    case 'summary':
      return { field: PURPLE, ink: WHITE };
    case 'caffeine':
    case 'habits':
      return { field: brand.orange, ink: onBrand };
    case 'volume':
    case 'collection':
      return { field: brand.blue, ink: onBrand };
    case 'money':
      return { field: brand.night, ink: WHITE };
    case 'product': {
      const field = signatureColour(w.product.item.sample.art);
      return { field, ink: inkOn(field) };
    }
  }
}

/** Average width of a character in the display face, as a share of its size. */
const DISPLAY_ADVANCE = 0.87;

/** Display type as large as one line allows. The web has no automatic fitting, and this never jumps. */
export function displaySize(text: string, width: number, max: number) {
  const fontSize = Math.min(max, Math.floor(width / (Math.max(1, text.length) * DISPLAY_ADVANCE)));
  return { fontFamily: fonts.displayHeavy, fontSize, lineHeight: Math.round(fontSize * 1.14), letterSpacing: -fontSize * 0.035 };
}

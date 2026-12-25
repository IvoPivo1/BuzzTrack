import type { DrinkEntry } from '@/domain/types';

let n = 0;

export function entry(localDate: string, patch: Partial<DrinkEntry> = {}): DrinkEntry {
  const localTime = patch.localTime ?? '12:00';
  return {
    id: `e${n++}`,
    productId: 'monster-original-green-500',
    product: {
      brand: 'Monster Energy', name: 'Original Green', flavour: 'Classic', code: 'Og', imageUrl: null,
      art: { base: '#000000', accent: '#FFFFFF', pattern: 'peaks' },
    },
    consumedAt: `${localDate}T${localTime}:00.000Z`,
    localDate, localTime, volumeMl: 500, caffeineMg: 160, price: 17.9, currency: 'SEK', note: '', isSample: false,
    ...patch,
  };
}

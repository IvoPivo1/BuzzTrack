import { addDays, toInstant, weekdayIndex } from '@/domain/dates';
import { snapshotOf } from '@/domain/products';
import type { DrinkEntry, Product } from '@/domain/types';

/** Small seeded generator, so the sample log is identical on every install. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weights make a believable drinker: a few favourites and an occasional experiment. */
const HABITS: readonly (readonly [string, number])[] = [
  ['monster-ultra-white-500', 20],
  ['nocco-caribbean-330', 15],
  ['monster-mango-loco-500', 13],
  ['red-bull-original-250', 12],
  ['nocco-miami-strawberry-330', 8],
  ['celsius-strawberry-lemonade-355', 7],
  ['monster-original-green-500', 6],
  ['red-bull-tropical-edition-250', 5],
  ['monster-ultra-paradise-500', 4],
  ['nocco-blood-orange-330', 4],
  ['monster-pipeline-punch-500', 3],
  ['celsius-mango-passion-355', 3],
  ['battery-original-330', 2],
  ['reign-melon-mania-500', 2],
  ['clean-drink-pear-330', 2],
  ['red-bull-sugarfree-250', 2],
  ['prime-original-330', 1],
];

const SLOTS = ['07:40', '09:15', '10:30', '12:50', '14:20', '15:45', '17:10'];
const NOTES = ['Before the gym', 'Long drive', 'Exam week', 'Shared with a friend', 'Two for one'];
export const SAMPLE_DAYS = 235;

export function createSampleEntries(catalogue: readonly Product[], today: string, nowTime: string): DrinkEntry[] {
  const random = mulberry32(2026);
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  const pool = HABITS.flatMap(([id, weight]) => {
    const product = byId.get(id);
    return product ? [{ product, weight }] : [];
  });
  const weightSum = pool.reduce((sum, p) => sum + p.weight, 0);
  const pick = () => {
    let roll = random() * weightSum;
    return (pool.find((p) => (roll -= p.weight) < 0) ?? pool[0]).product;
  };

  const entries: DrinkEntry[] = [];
  for (let back = SAMPLE_DAYS; back >= 0; back--) {
    const localDate = addDays(today, -back);
    const chance = weekdayIndex(localDate) >= 5 ? 0.35 : 0.58;
    const count = random() < chance ? (random() < 0.14 ? 2 : 1) : 0;
    for (let i = 0; i < count; i++) {
      const product = pick();
      const localTime = SLOTS[Math.min(SLOTS.length - 1, Math.floor(random() * 4) + i * 3)];
      const priceRoll = random();
      const noteRoll = random();
      // Nothing may be logged in the future.
      if (back === 0 && localTime > nowTime) continue;
      const base = product.defaultPriceSek ?? 20;
      entries.push({
        id: `sample-${localDate}-${i}`,
        productId: product.id,
        product: snapshotOf(product),
        consumedAt: toInstant(localDate, localTime),
        localDate,
        localTime,
        volumeMl: product.volumeMl,
        caffeineMg: product.caffeineMg,
        // Some without a price, some on offer: the statistics have to cope with both.
        price: priceRoll < 0.06 ? null : priceRoll < 0.3 ? base - 3 : base,
        currency: 'SEK',
        note: noteRoll < 0.08 ? NOTES[Math.floor((noteRoll / 0.08) * NOTES.length)] : '',
        isSample: true,
      });
    }
  }
  return entries;
}

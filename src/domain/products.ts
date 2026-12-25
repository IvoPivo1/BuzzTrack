import type { Product, ProductSnapshot } from './types';

export function snapshotOf(p: Product): ProductSnapshot {
  return { brand: p.brand, name: p.name, flavour: p.flavour, code: p.code, art: p.art, imageUrl: p.imageUrl };
}

export function caffeinePer100(p: Pick<Product, 'caffeineMg' | 'volumeMl'>): number | null {
  return p.caffeineMg === null || p.volumeMl <= 0 ? null : (p.caffeineMg / p.volumeMl) * 100;
}

/** Caffeine for another can size at the same strength, to the nearest 0.1 mg. */
export function scaleCaffeine(p: Pick<Product, 'caffeineMg' | 'volumeMl'>, volumeMl: number): number | null {
  if (volumeMl === p.volumeMl) return p.caffeineMg;
  const per100 = caffeinePer100(p);
  return per100 === null ? null : Number(((per100 * volumeMl) / 100).toFixed(1));
}

const normalise = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Lower case, without accents and punctuation, for comparing names. */
export const wordsOf = (s: string) => normalise(s).split(/[^a-z0-9]+/).filter(Boolean);

const haystacks = new WeakMap<Product, string>();

/** Every word must match somewhere in the brand, name or flavour. Ignores accents, so "limon" finds Limón. */
export function searchProducts(products: readonly Product[], query: string, brand: string | null): Product[] {
  const words = normalise(query).split(/\s+/).filter(Boolean);
  return products.filter((p) => {
    if (!p.active || (brand !== null && p.brand !== brand)) return false;
    let text = haystacks.get(p);
    if (text === undefined) {
      text = normalise(`${p.brand} ${p.name} ${p.flavour}`);
      haystacks.set(p, text);
    }
    return words.every((w) => text.includes(w));
  });
}

/** Wide groups for browsing, because nearly every drink has a flavour text of its own. */
const FLAVOUR_WORDS = {
  Classic: ['classic'],
  Citrus: ['citrus', 'lemon', 'lime', 'orange', 'lemonade', 'grapefruit', 'pomelo', 'satsuma', 'sudachi', 'yuzu'],
  Berry: ['berry', 'berries', 'strawberry', 'blueberry', 'raspberry', 'cherry', 'red fruit', 'juneberry', 'blackcurrant', 'blackberry', 'cranberry', 'salmonberry'],
  Tropical: ['tropical', 'mango', 'pineapple', 'coconut', 'passion', 'guava', 'kiwi', 'cactus', 'exotic', 'mangosteen', 'papaya', 'rambutan', 'lychee', 'dragon fruit'],
  'Peach and apricot': ['peach', 'nectarine', 'apricot'],
  'Apple and pear': ['apple', 'pear'],
  Melon: ['melon', 'watermelon'],
  Grape: ['grape'],
  'Cola and soda': ['cola', 'soda'],
  Other: [],
} as const;

export type FlavourFamily = keyof typeof FLAVOUR_WORDS;
export const FLAVOUR_FAMILIES = Object.keys(FLAVOUR_WORDS) as FlavourFamily[];

const families = new Map<string, readonly FlavourFamily[]>();

/** "Kiwi and lime" is both Tropical and Citrus. A flavour without a known word is Other. */
export function flavourFamilies(flavour: string): readonly FlavourFamily[] {
  let result = families.get(flavour);
  if (!result) {
    const text = ` ${wordsOf(flavour).join(' ')} `;
    const found = FLAVOUR_FAMILIES.filter((f) => FLAVOUR_WORDS[f].some((w) => text.includes(` ${w} `)));
    result = found.length > 0 ? found : ['Other'];
    families.set(flavour, result);
  }
  return result;
}

/** Keeps each brand together. Drinks added later arrive after everything the phone already had. */
export function groupByBrand(products: readonly Product[]): Product[] {
  const brands = new Map<string, Product[]>();
  for (const p of products) {
    const group = brands.get(p.brand);
    if (group) group.push(p);
    else brands.set(p.brand, [p]);
  }
  return [...brands.values()].flat();
}

/** "Mango Loco" becomes ML, "Original" becomes Or. */
export function codeFor(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase() + words[0].slice(1, 2).toLowerCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

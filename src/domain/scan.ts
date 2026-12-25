import { wordsOf } from './products';
import type { Product } from './types';

/** What the camera scanner reports. Mirrors `Recognition` in supabase/functions/scan-drink. */
export interface ScanResult {
  scanId: string;
  isDrink: boolean;
  /** Catalogue products, best first. */
  productIds: string[];
  /** False when the AI is guessing between variants. */
  sure: boolean;
  /** The can's own words. Empty when unreadable. */
  brand: string;
  name: string;
  flavour: string;
  volumeMl: number | null;
  /** True when the size was read from the can instead of judged by eye. */
  volumeRead: boolean;
}

export interface ScanMatch {
  /** null when this drink is in neither the catalogue nor the user's own list. */
  best: Product | null;
  sure: boolean;
  /** Other products it could be. */
  others: Product[];
}

const MAX_OTHERS = 3;
const LIKELY = 0.5;

/** Share of the product's name that was read from the can, or 0 for another brand. */
function likeness(seenBrand: ReadonlySet<string>, seenName: ReadonlySet<string>, p: Product): number {
  const share = (words: string[], seen: ReadonlySet<string>) => words.filter((w) => seen.has(w)).length / Math.max(words.length, 1);
  return share(wordsOf(p.brand), seenBrand) < 0.5 ? 0 : share(wordsOf(p.name), seenName);
}

/**
 * Turns what the AI saw into products this phone knows. The AI only picks from the shared
 * catalogue, so drinks the user added are compared by name here.
 */
export function matchScan(scan: ScanResult, products: readonly Product[]): ScanMatch {
  if (!scan.isDrink) return { best: null, sure: false, others: [] };
  const byId = new Map(products.map((p) => [p.id, p]));
  const picked = scan.productIds.flatMap((id) => {
    const p = byId.get(id);
    return p?.active ? [p] : [];
  });
  const seenBrand = new Set(wordsOf(`${scan.brand} ${scan.name}`));
  const seenName = new Set(wordsOf(`${scan.name} ${scan.flavour}`));
  const scored = products
    .filter((p) => p.active)
    .map((p) => ({ p, score: likeness(seenBrand, seenName, p) }))
    .filter(({ score }) => score >= LIKELY)
    .sort((a, b) => b.score - a.score);
  const own = scored.find(({ p, score }) => p.isCustom && score === 1)?.p;

  const best = picked[0] ?? own ?? null;
  const others = [...new Set([...picked, ...(own ? [own] : []), ...scored.map(({ p }) => p)])].filter((p) => p !== best);
  return { best, sure: best !== null && scan.sure, others: others.slice(0, MAX_OTHERS) };
}

/** "NOCCO Caribbean", or what little could be read. */
export const seenName = (scan: ScanResult) => [scan.brand, scan.name].filter(Boolean).join(' ');

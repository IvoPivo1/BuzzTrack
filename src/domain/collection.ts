import { productKey, rankProducts } from './stats';
import type { DrinkEntry, Product, ProductSnapshot } from './types';

export interface CollectedProduct {
  key: string;
  productId: string | null;
  /** As it was on the latest entry. */
  product: ProductSnapshot;
  count: number;
  firstDate: string;
  /** The instant of the first one, which puts finds from the same day in order. */
  firstAt: string;
  lastDate: string;
}

export interface CollectionSummary {
  /** Newest discovery first. One item per product, however often it was drunk. */
  items: CollectedProduct[];
  /** Counted against the shared catalogue only; custom drinks are extras. */
  discovered: number;
  catalogueSize: number;
}

export interface Favourite {
  product: ProductSnapshot;
  /** False when it is simply the drink that was logged most. */
  picked: boolean;
  count: number;
}

/** The drink someone picked, or the one they had most. Nobody has a favourite before having one twice. */
export function favouriteOf(entries: readonly DrinkEntry[], products: readonly Product[], pickedId: string | null): Favourite | null {
  const ranked = rankProducts(collectibleEntries(entries));
  const picked = products.find((p) => p.id === pickedId);
  if (picked) return { product: picked, picked: true, count: ranked.find((r) => r.key === picked.id)?.count ?? 0 };
  return ranked[0]?.count > 1 ? { product: ranked[0].sample, picked: false, count: ranked[0].count } : null;
}

/** Sample drinks fill the collection only until the first real one, so a real collection starts at zero. */
export function collectibleEntries(entries: readonly DrinkEntry[]): readonly DrinkEntry[] {
  const real = entries.filter((e) => !e.isSample);
  return real.length > 0 ? real : entries;
}

/** Derived from the drink log, so it can never disagree with it. Expects entries sorted newest first. */
export function summariseCollection(
  entries: readonly DrinkEntry[],
  catalogue: readonly Product[],
): CollectionSummary {
  const map = new Map<string, CollectedProduct>();
  for (const e of collectibleEntries(entries)) {
    const key = productKey(e);
    const item = map.get(key);
    if (!item) {
      map.set(key, {
        key, productId: e.productId, product: e.product, count: 1,
        firstDate: e.localDate, firstAt: e.consumedAt, lastDate: e.localDate,
      });
      continue;
    }
    item.count++;
    if (e.localDate < item.firstDate) item.firstDate = e.localDate;
    if (e.localDate > item.lastDate) item.lastDate = e.localDate;
    if (e.consumedAt < item.firstAt) item.firstAt = e.consumedAt;
  }
  const active = new Set(catalogue.filter((p) => p.active).map((p) => p.id));
  const items = [...map.values()].sort(
    (a, b) => b.firstAt.localeCompare(a.firstAt) || a.product.name.localeCompare(b.product.name),
  );
  return {
    items,
    discovered: items.filter((i) => i.productId !== null && active.has(i.productId)).length,
    catalogueSize: active.size,
  };
}

/** How full the collection is, 0 to 1. */
export const completion = ({ discovered, catalogueSize }: CollectionSummary) =>
  catalogueSize > 0 ? discovered / catalogueSize : 0;

/** Rounded down, so it only says 100 when nothing is missing. */
export const completionPercent = (summary: CollectionSummary) => Math.floor(completion(summary) * 100);

export interface CollectionStats {
  /** Different drinks found, own drinks included. */
  uniqueProducts: number;
  brandsFound: number;
  /** Most different drinks found. */
  topBrand: { name: string; count: number } | null;
  /** Drunk most often. */
  topProduct: CollectedProduct | null;
  remaining: number;
}

export function collectionStats({ items, discovered, catalogueSize }: CollectionSummary): CollectionStats {
  const brands = new Map<string, number>();
  for (const { product } of items) brands.set(product.brand, (brands.get(product.brand) ?? 0) + 1);
  const [top] = [...brands].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return {
    uniqueProducts: items.length,
    brandsFound: brands.size,
    topBrand: top ? { name: top[0], count: top[1] } : null,
    topProduct: items.reduce<CollectedProduct | null>((best, i) => (best === null || i.count > best.count ? i : best), null),
    remaining: catalogueSize - discovered,
  };
}

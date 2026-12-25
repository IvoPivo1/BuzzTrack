import { productKey } from './stats';
import type { DrinkEntry, Product, ProductSnapshot } from './types';

export interface CollectedProduct {
  key: string;
  productId: string | null;
  product: ProductSnapshot;
  count: number;
  firstDate: string;
  lastDate: string;
}

export interface CollectionSummary {
  /** Newest discovery first. One item per product, however often it was drunk. */
  items: CollectedProduct[];
  /** Counted against the shared catalogue only; custom drinks are extras. */
  discovered: number;
  catalogueSize: number;
}

/** Derived from the drink log, so it can never disagree with it. */
export function summariseCollection(
  entries: readonly DrinkEntry[],
  catalogue: readonly Product[],
): CollectionSummary {
  const map = new Map<string, CollectedProduct>();
  for (const e of entries) {
    const key = productKey(e);
    const item = map.get(key);
    if (!item) {
      map.set(key, {
        key, productId: e.productId, product: e.product, count: 1, firstDate: e.localDate, lastDate: e.localDate,
      });
      continue;
    }
    item.count++;
    if (e.localDate < item.firstDate) item.firstDate = e.localDate;
    if (e.localDate > item.lastDate) item.lastDate = e.localDate;
  }
  const active = new Set(catalogue.filter((p) => p.active).map((p) => p.id));
  const items = [...map.values()].sort(
    (a, b) => b.firstDate.localeCompare(a.firstDate) || a.product.name.localeCompare(b.product.name),
  );
  return {
    items,
    discovered: items.filter((i) => i.productId !== null && active.has(i.productId)).length,
    catalogueSize: active.size,
  };
}

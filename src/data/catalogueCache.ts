import { groupByBrand } from '@/domain/products';
import type { Product } from '@/domain/types';

import { CATALOGUE } from './catalogue';
import { readJson, writeJson } from './storage';

const KEY = 'buzztrack/v1/catalogue';
const PAGE = 500;

interface Cached {
  products: readonly Product[];
  /** Number of the last catalogue change this phone has. */
  rev: number;
}

export interface CataloguePage {
  records: readonly Product[];
  rev: number;
  more: boolean;
}

const load = () => readJson<Cached>(KEY, { products: CATALOGUE, rev: 0 });

/** The last catalogue this phone received, or the bundled one before the first connection. */
export const loadCatalogue = async () => groupByBrand((await load()).products);

/** Fetches only what changed since last time. Returns null when nothing did. */
export async function refreshCatalogue(
  pull: (afterRev: number, limit: number) => Promise<CataloguePage>,
): Promise<readonly Product[] | null> {
  const cached = await load();
  const byId = new Map(cached.products.map((p) => [p.id, p]));
  let { rev } = cached;
  let changed = false;
  for (;;) {
    const page = await pull(rev, PAGE);
    for (const product of page.records) byId.set(product.id, product);
    changed ||= page.records.length > 0;
    rev = page.rev;
    if (!page.more) break;
  }
  if (!changed) return null;
  const products = groupByBrand([...byId.values()]);
  await writeJson(KEY, { products, rev } satisfies Cached);
  return products;
}

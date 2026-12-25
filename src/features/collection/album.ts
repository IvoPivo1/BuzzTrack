import type { CollectedProduct } from '@/domain/collection';
import { flavourFamilies, searchProducts, type FlavourFamily } from '@/domain/products';
import type { Product, ProductCategory } from '@/domain/types';

/** One place in the album: a drink that was found, or one that is still missing. */
export interface AlbumItem {
  key: string;
  product: Product;
  /** null while the drink is still to be found. */
  found: CollectedProduct | null;
}

export type CaffeineBand = 'low' | 'middle' | 'high' | 'unknown';
export type FoundFilter = 'all' | 'found' | 'missing';

export interface AlbumFilter {
  brand: string | null;
  flavour: FlavourFamily | null;
  category: ProductCategory | null;
  caffeine: CaffeineBand | null;
  volumeMl: number | null;
}

export const NO_ALBUM_FILTER: AlbumFilter = { brand: null, flavour: null, category: null, caffeine: null, volumeMl: null };

export const activeAlbumFilters = (f: AlbumFilter) => Object.values(f).filter((v) => v !== null).length;

export function caffeineBand(mg: number | null): CaffeineBand {
  if (mg === null) return 'unknown';
  if (mg < 100) return 'low';
  return mg <= 160 ? 'middle' : 'high';
}

/**
 * Every active catalogue drink in catalogue order, then what was found outside it: retired
 * drinks, the user's own, and own drinks they have deleted since.
 */
export function albumItems(items: readonly CollectedProduct[], products: readonly Product[]): AlbumItem[] {
  const found = new Map(items.map((i) => [i.key, i]));
  const album: AlbumItem[] = [];
  for (const product of products) {
    if (product.isCustom || !product.active) continue;
    album.push({ key: product.id, product, found: found.get(product.id) ?? null });
    found.delete(product.id);
  }
  const byId = new Map(products.map((p) => [p.id, p]));
  for (const item of found.values()) album.push({ key: item.key, product: byId.get(item.key) ?? goneProduct(item), found: item });
  return album;
}

/** A deleted drink, rebuilt from its last entry. Its size and caffeine are no longer known. */
function goneProduct({ key, product }: CollectedProduct): Product {
  return {
    ...product, id: key, volumeMl: 0, caffeineMg: null, defaultPriceSek: null, category: 'energy',
    active: false, isCustom: true, caffeineChecked: false,
  };
}

export function filterAlbum(album: readonly AlbumItem[], f: AlbumFilter, show: FoundFilter, query: string): AlbumItem[] {
  const matches = query.trim() ? new Set(searchProducts(album.map((i) => ({ ...i.product, active: true })), query, null).map((p) => p.id)) : null;
  return album.filter(
    ({ key, product: p, found }) =>
      (show === 'all' || (show === 'found') === (found !== null)) &&
      (f.brand === null || p.brand === f.brand) &&
      (f.flavour === null || flavourFamilies(p.flavour).includes(f.flavour)) &&
      (f.category === null || p.category === f.category) &&
      (f.caffeine === null || caffeineBand(p.caffeineMg) === f.caffeine) &&
      (f.volumeMl === null || p.volumeMl === f.volumeMl) &&
      (matches === null || matches.has(key)),
  );
}

export const EXTRAS = 'Your own finds';

export type AlbumRow =
  | { kind: 'page'; key: string; title: string; found: number; total: number; lead: Product }
  | { kind: 'cans'; key: string; items: AlbumItem[] };

/** Lays the album out in one page per brand. The figures on a page ignore the filters. */
export function albumRows(shown: readonly AlbumItem[], album: readonly AlbumItem[], columns: number): AlbumRow[] {
  const pageOf = ({ product: p }: AlbumItem) => (p.isCustom || !p.active ? EXTRAS : p.brand);
  const totals = new Map<string, { found: number; total: number; lead: Product }>();
  for (const item of album) {
    const page = totals.get(pageOf(item)) ?? { found: 0, total: 0, lead: item.product };
    page.total++;
    if (item.found) page.found++;
    totals.set(pageOf(item), page);
  }
  const pages = new Map<string, AlbumItem[]>();
  for (const item of shown) {
    const page = pages.get(pageOf(item));
    if (page) page.push(item);
    else pages.set(pageOf(item), [item]);
  }
  return [...pages].flatMap(([title, items]): AlbumRow[] => {
    const rows: AlbumRow[] = [{ kind: 'page', key: `page/${title}`, title, ...totals.get(title)! }];
    for (let i = 0; i < items.length; i += columns) {
      rows.push({ kind: 'cans', key: items[i].key, items: items.slice(i, i + columns) });
    }
    return rows;
  });
}

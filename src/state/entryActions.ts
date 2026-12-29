import { toDateKey, toInstant, toTimeKey, yearOf } from '@/domain/dates';
import { snapshotOf } from '@/domain/products';
import type { Currency, DrinkEntry, Product } from '@/domain/types';

export interface DrinkDraft {
  localDate: string;
  localTime: string;
  volumeMl: number;
  caffeineMg: number | null;
  price: number | null;
  note: string;
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Prices in the catalogue are Swedish. In another currency, what this drink cost last time is the best guess. */
function usualPrice(product: Product, currency: Currency, entries: readonly DrinkEntry[]): number | null {
  if (currency === 'SEK') return product.defaultPriceSek;
  return entries.find((e) => e.productId === product.id && e.price !== null && e.currency === currency)?.price ?? null;
}

/** Expects entries sorted newest first. */
export function defaultDraft(product: Product, currency: Currency, entries: readonly DrinkEntry[], now = new Date()): DrinkDraft {
  return {
    localDate: toDateKey(now),
    localTime: toTimeKey(now),
    volumeMl: product.volumeMl,
    caffeineMg: product.caffeineMg,
    price: usualPrice(product, currency, entries),
    note: '',
  };
}

export function createEntry(product: Product, draft: DrinkDraft, currency: Currency): DrinkEntry {
  return {
    ...draft,
    id: newId(),
    productId: product.id,
    product: snapshotOf(product),
    consumedAt: toInstant(draft.localDate, draft.localTime),
    currency,
    isSample: false,
  };
}

/** Newest first. Compared by local day and time, the way the user reads the list. */
export function sortEntries(entries: readonly DrinkEntry[]): DrinkEntry[] {
  const key = (e: DrinkEntry) => `${e.localDate}T${e.localTime}`;
  return [...entries].sort((a, b) => key(b).localeCompare(key(a)) || b.consumedAt.localeCompare(a.consumedAt));
}

/** Years whose stored entries differ between two versions of the log. */
export function changedYears(before: readonly DrinkEntry[], after: readonly DrinkEntry[]): string[] {
  const old = new Set(before);
  const next = new Set(after);
  const years = new Set<string>();
  for (const e of before) if (!next.has(e)) years.add(yearOf(e.localDate));
  for (const e of after) if (!old.has(e)) years.add(yearOf(e.localDate));
  return [...years];
}

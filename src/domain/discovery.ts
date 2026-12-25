import { achievementProgress, type AchievementProgress } from './achievements';
import { summariseCollection } from './collection';
import { productKey } from './stats';
import type { DrinkEntry, Product, ProductSnapshot } from './types';

export interface Discovery {
  entryId: string;
  product: ProductSnapshot;
  /** Catalogue drinks found, this one included. */
  discovered: number;
  catalogueSize: number;
  /** False for the user's own drinks, which are extras on top of the catalogue. */
  inCatalogue: boolean;
  unlocked: AchievementProgress[];
}

/** What a newly logged drink adds to the collection, or null when it was already there. */
export function discoveryOf(
  entry: DrinkEntry,
  before: readonly DrinkEntry[],
  catalogue: readonly Product[],
): Discovery | null {
  const real = before.filter((e) => !e.isSample);
  const key = productKey(entry);
  if (real.some((e) => productKey(e) === key)) return null;
  const old = summariseCollection(real, catalogue);
  const now = summariseCollection([entry, ...real], catalogue);
  const had = new Set(achievementProgress(old.items).filter((a) => a.unlockedOn !== null).map((a) => a.id));
  return {
    entryId: entry.id,
    product: entry.product,
    discovered: now.discovered,
    catalogueSize: now.catalogueSize,
    inCatalogue: now.discovered > old.discovered,
    unlocked: achievementProgress(now.items).filter((a) => a.unlockedOn !== null && !had.has(a.id)),
  };
}

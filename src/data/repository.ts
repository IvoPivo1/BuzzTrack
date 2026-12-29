import type { DrinkEntry, Preferences, Product, Rating } from '@/domain/types';
import type { SyncState } from '@/sync/changes';

/**
 * The copy of a person's data on this phone. Every screen reads from it and every change
 * is saved to it first, so the app works the same with and without a connection. For
 * someone who is signed in, `src/sync` keeps it equal to their account.
 */
export interface Repository {
  loadCustomProducts(): Promise<Product[]>;
  saveCustomProducts(products: readonly Product[]): Promise<void>;
  loadEntries(): Promise<DrinkEntry[]>;
  /** Persists the full log. `changedYears` lets an implementation write only what moved. */
  saveEntries(entries: readonly DrinkEntry[], changedYears: readonly string[]): Promise<void>;
  loadRatings(): Promise<Rating[]>;
  saveRatings(ratings: readonly Rating[]): Promise<void>;
  loadPreferences(): Promise<Preferences>;
  savePreferences(preferences: Preferences): Promise<void>;
  loadSync(): Promise<SyncState>;
  saveSync(sync: SyncState): Promise<void>;
  /** Removes everything this repository holds from the phone. */
  clear(): Promise<void>;
}

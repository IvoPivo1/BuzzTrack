import type { DrinkEntry, Preferences, Product } from '@/domain/types';

/**
 * Everything the app needs from storage. Phase 1 keeps data on the device; the
 * Supabase version in Phase 2 implements the same interface and replaces it in
 * `src/data/index.ts`. Screens never import a repository directly.
 */
export interface Repository {
  loadCatalogue(): Promise<Product[]>;
  loadCustomProducts(): Promise<Product[]>;
  saveCustomProducts(products: readonly Product[]): Promise<void>;
  loadEntries(): Promise<DrinkEntry[]>;
  /** Persists the full log. `changedYears` lets an implementation write only what moved. */
  saveEntries(entries: readonly DrinkEntry[], changedYears: readonly string[]): Promise<void>;
  loadPreferences(): Promise<Preferences>;
  savePreferences(preferences: Preferences): Promise<void>;
  /** True until the sample log has been offered once on this device. */
  isFirstRun(): Promise<boolean>;
  markStarted(): Promise<void>;
}

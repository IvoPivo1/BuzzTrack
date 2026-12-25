/**
 * Core domain types. They mirror the tables in Supabase (products, custom_products,
 * drink_entries, user_preferences). `cloud/rows.ts` translates between the two.
 */

export type ProductCategory = 'energy' | 'performance' | 'functional';

export type CanPattern = 'peaks' | 'halves' | 'waves' | 'rings' | 'slashes' | 'burst' | 'steps' | 'dots';

/** Colours and pattern for the illustrated can shown until licensed photos exist. */
export interface CanArt {
  base: string;
  accent: string;
  pattern: CanPattern;
}

export interface Product {
  id: string;
  brand: string;
  name: string;
  /** Plain-language flavour family, used for search and filters. */
  flavour: string;
  /** One- or two-letter code printed on the illustrated can. */
  code: string;
  volumeMl: number;
  /** null means "not known", which is different from 0 (caffeine free). */
  caffeineMg: number | null;
  /** Indicative shelf price. null when we have no figure. */
  defaultPriceSek: number | null;
  /** Licensed product photo. Falls back to `art` when null. */
  imageUrl: string | null;
  art: CanArt;
  category: ProductCategory;
  active: boolean;
  isCustom: boolean;
  /** True when the caffeine figure is backed by a source in catalogue.ts. */
  caffeineChecked: boolean;
}

/** Copied on to each entry, so history survives catalogue edits and deletions. */
export type ProductSnapshot = Pick<Product, 'brand' | 'name' | 'flavour' | 'code' | 'art' | 'imageUrl'>;

export interface DrinkEntry {
  id: string;
  /** null once a custom product behind the entry has been deleted. */
  productId: string | null;
  product: ProductSnapshot;
  /** The instant, in UTC. */
  consumedAt: string;
  /**
   * Calendar day and clock time where the drink was logged. Statistics group by
   * these, so travelling to another time zone never moves a drink to another day
   * or another year.
   */
  localDate: string; // YYYY-MM-DD
  localTime: string; // HH:mm
  volumeMl: number;
  caffeineMg: number | null;
  price: number | null;
  currency: Currency;
  note: string;
  /** Sample entries can be cleared without touching real ones. */
  isSample: boolean;
}

export type Currency = 'SEK';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Preferences {
  displayName: string;
  /** Small square JPEG as a data URL, so it travels with the other settings. null shows an icon instead. */
  avatar: string | null;
  caffeineReferenceMg: number;
  currency: Currency;
  theme: ThemePreference;
}

export const DEFAULT_PREFERENCES: Preferences = {
  displayName: '',
  avatar: null,
  caffeineReferenceMg: 400,
  currency: 'SEK',
  theme: 'system',
};

/** EFSA's 2015 opinion: up to 400 mg a day raises no safety concern for healthy, non-pregnant adults. */
export const MAX_CAFFEINE_REFERENCE_MG = 400;
export const MIN_CAFFEINE_REFERENCE_MG = 50;

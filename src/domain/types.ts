/**
 * Core domain types. They mirror the tables in Supabase (products, custom_products,
 * drink_entries, product_ratings, user_preferences). `cloud/rows.ts` translates between the two.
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

/** The countries the app is sold in. `format.ts` writes the amounts. */
export const CURRENCIES = ['SEK', 'EUR', 'NOK', 'DKK', 'GBP', 'MKD', 'RSD', 'BAM'] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Stars for a drink. The id is the product's, so there is one per drink. */
export interface Rating {
  id: string;
  /** 1 to 5. */
  stars: number;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Preferences {
  displayName: string;
  /** Small square JPEG as a data URL, so it travels with the other settings. null shows an icon instead. */
  avatar: string | null;
  caffeineReferenceMg: number;
  /** What new prices are in. Drinks keep the currency they were logged with. */
  currency: Currency;
  theme: ThemePreference;
  /** null shows the drink that was logged most. */
  favouriteProductId: string | null;
  /** HH:mm. Drinks close to it get a sleep warning. null turns that off. */
  bedtime: string | null;
  /** Lets friends see which catalogue drinks were logged today. */
  shareToday: boolean;
  /** Lets friends see the stars for catalogue drinks. */
  shareRatings: boolean;
  /** Given by the developer in the database. The app shows it and never sends it. */
  badge: Badge | null;
}

export type Badge = 'owner';

export const DEFAULT_PREFERENCES: Preferences = {
  displayName: '',
  avatar: null,
  caffeineReferenceMg: 400,
  currency: 'SEK',
  theme: 'system',
  favouriteProductId: null,
  bedtime: '23:00',
  shareToday: false,
  shareRatings: false,
  badge: null,
};

/** EFSA's 2015 opinion: up to 400 mg a day raises no safety concern for healthy, non-pregnant adults. */
export const MAX_CAFFEINE_REFERENCE_MG = 400;
export const MIN_CAFFEINE_REFERENCE_MG = 50;

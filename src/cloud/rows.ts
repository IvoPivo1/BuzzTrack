import type { Badge, CanArt, Currency, DrinkEntry, Preferences, Product, ProductCategory, ProductSnapshot, Rating, ThemePreference } from '@/domain/types';
import type { RemoteRecord } from '@/sync/remote';

/** Database rows as the API sends them, and their translation to and from the app's types. */

interface ProductColumns {
  brand: string;
  name: string;
  flavour: string;
  code: string;
  volume_ml: number;
  caffeine_mg: number | null;
  default_price_sek: number | null;
  image_url: string | null;
  art: CanArt;
  category: ProductCategory;
}

export interface ProductRow extends ProductColumns {
  id: string;
  active: boolean;
  caffeine_checked: boolean;
  rev: number;
}

export interface CustomProductRow extends ProductColumns {
  id: string;
  edited_at: string;
  deleted_at: string | null;
  rev: number;
}

export interface EntryRow {
  id: string;
  product_id: string | null;
  custom_product_id: string | null;
  product: ProductSnapshot;
  consumed_at: string;
  local_date: string;
  local_time: string;
  volume_ml: number;
  caffeine_mg: number | null;
  price: number | null;
  currency: Currency;
  note: string;
  edited_at: string;
  deleted_at: string | null;
  rev: number;
}

/** Postgres writes "+00:00" and microseconds; the app compares times as text in one format. */
const iso = (time: string) => new Date(time).toISOString();
const artFrom = ({ base, accent, pattern }: CanArt): CanArt => ({ base, accent, pattern });

function productFrom(row: ProductColumns & { id: string }, extra: Pick<Product, 'active' | 'isCustom' | 'caffeineChecked'>): Product {
  return {
    id: row.id, brand: row.brand, name: row.name, flavour: row.flavour, code: row.code, volumeMl: row.volume_ml,
    caffeineMg: row.caffeine_mg, defaultPriceSek: row.default_price_sek, imageUrl: row.image_url, art: artFrom(row.art),
    category: row.category, ...extra,
  };
}

export const catalogueProductFrom = (row: ProductRow): Product =>
  productFrom(row, { active: row.active, isCustom: false, caffeineChecked: row.caffeine_checked });

export const customProductFrom = (row: CustomProductRow): RemoteRecord<Product> => ({
  id: row.id,
  at: iso(row.edited_at),
  value: row.deleted_at ? null : productFrom(row, { active: true, isCustom: true, caffeineChecked: false }),
});

export function entryFrom(row: EntryRow): RemoteRecord<DrinkEntry> {
  const at = iso(row.edited_at);
  if (row.deleted_at) return { id: row.id, at, value: null };
  const { brand, name, flavour, code, art, imageUrl } = row.product;
  return {
    id: row.id,
    at,
    value: {
      id: row.id,
      productId: row.product_id ?? row.custom_product_id,
      product: { brand, name, flavour, code, art: artFrom(art), imageUrl },
      consumedAt: iso(row.consumed_at),
      localDate: row.local_date,
      localTime: row.local_time.slice(0, 5),
      volumeMl: row.volume_ml,
      caffeineMg: row.caffeine_mg,
      price: row.price,
      currency: row.currency,
      note: row.note,
      isSample: false,
    },
  };
}

/**
 * Every row in a batch has the same columns. The API fills a column that is missing from
 * one row with null for that row, so deletions list theirs too.
 */
export function entryToRow(userId: string, { id, at, value }: RemoteRecord<DrinkEntry>) {
  const custom = value?.productId?.startsWith('custom-') ?? false;
  return {
    user_id: userId,
    id,
    product_id: custom ? null : (value?.productId ?? null),
    custom_product_id: custom ? value!.productId : null,
    product: value?.product ?? null,
    consumed_at: value?.consumedAt ?? null,
    local_date: value?.localDate ?? null,
    local_time: value?.localTime ?? null,
    volume_ml: value?.volumeMl ?? null,
    caffeine_mg: value?.caffeineMg ?? null,
    price: value?.price ?? null,
    currency: value?.currency ?? 'SEK',
    note: value?.note ?? null,
    edited_at: at,
    deleted_at: value ? null : at,
  };
}

export function customProductToRow(userId: string, { id, at, value }: RemoteRecord<Product>) {
  return {
    user_id: userId,
    id,
    brand: value?.brand ?? null,
    name: value?.name ?? null,
    flavour: value?.flavour ?? '',
    code: value?.code ?? '?',
    volume_ml: value?.volumeMl ?? null,
    caffeine_mg: value?.caffeineMg ?? null,
    default_price_sek: value?.defaultPriceSek ?? null,
    image_url: value?.imageUrl ?? null,
    art: value?.art ?? null,
    category: value?.category ?? 'energy',
    edited_at: at,
    deleted_at: value ? null : at,
  };
}

export interface RatingRow {
  product_id: string;
  stars: number | null;
  edited_at: string;
  deleted_at: string | null;
  rev: number;
}

export const ratingFrom = (row: RatingRow): RemoteRecord<Rating> => ({
  id: row.product_id,
  at: iso(row.edited_at),
  value: row.stars === null ? null : { id: row.product_id, stars: row.stars },
});

export const ratingToRow = (userId: string, { id, at, value }: RemoteRecord<Rating>) => ({
  user_id: userId, product_id: id, stars: value?.stars ?? null, edited_at: at, deleted_at: value ? null : at,
});

export interface PreferencesRow {
  caffeine_reference_mg: number;
  currency: Currency;
  theme: ThemePreference;
  favourite_product_id: string | null;
  bedtime: string | null;
  share_today: boolean;
  share_ratings: boolean;
  edited_at: string;
  users: { display_name: string; avatar: string | null; badge: Badge | null };
}

export const preferencesFrom = (row: PreferencesRow): { at: string; value: Preferences } => ({
  at: iso(row.edited_at),
  value: {
    displayName: row.users.display_name,
    avatar: row.users.avatar,
    caffeineReferenceMg: row.caffeine_reference_mg,
    currency: row.currency,
    theme: row.theme,
    favouriteProductId: row.favourite_product_id,
    bedtime: row.bedtime,
    shareToday: row.share_today,
    shareRatings: row.share_ratings,
    badge: row.users.badge,
  },
});

/** The name, picture and badge live in `users`. The badge is not the app's to change. */
export const preferencesToRow = (at: string, value: Preferences) => ({
  caffeine_reference_mg: value.caffeineReferenceMg,
  currency: value.currency,
  theme: value.theme,
  favourite_product_id: value.favouriteProductId,
  bedtime: value.bedtime,
  share_today: value.shareToday,
  share_ratings: value.shareRatings,
  edited_at: at,
});

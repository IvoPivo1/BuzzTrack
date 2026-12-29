import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';

import type { CataloguePage } from '@/data/catalogueCache';
import { SyncError, type SyncRemote } from '@/sync/remote';

import {
  catalogueProductFrom, customProductFrom, customProductToRow, entryFrom, entryToRow, preferencesFrom, preferencesToRow,
  ratingFrom, ratingToRow, type CustomProductRow, type EntryRow, type PreferencesRow, type ProductRow, type RatingRow,
} from './rows';

function toSyncError({ code, message }: Pick<PostgrestError, 'code' | 'message'>, status: number): SyncError {
  // The only link that can break is the one to the user: the account was deleted.
  if (status === 401 || code === '23503') return new SyncError('signed-out', message);
  // Class 22 is a value of the wrong kind, class 23 a value outside the limits.
  if (/^2[23]/.test(code)) return new SyncError('rejected', message);
  // supabase-js reports a failed connection as status 0. Server trouble passes on its own too.
  if (status === 0 || status >= 500 || status === 429) return new SyncError('offline', message);
  return new SyncError('failed', `${code} ${message}`);
}

interface Answer<T> {
  data: T;
  error: PostgrestError | null;
  status: number;
}

async function read<T>(request: PromiseLike<Answer<unknown>>): Promise<T> {
  const { data, error, status } = await request;
  if (error) throw toSyncError(error, status);
  return data as T;
}

const pageOf = <R extends { rev: number }, T>(rows: R[], afterRev: number, limit: number, from: (row: R) => T) => ({
  records: rows.map(from),
  rev: rows.at(-1)?.rev ?? afterRev,
  more: rows.length === limit,
});

/** Everyone can read the catalogue, signed in or not. */
export const pullCatalogue =
  (client: SupabaseClient) =>
  async (afterRev: number, limit: number): Promise<CataloguePage> =>
    pageOf(
      await read<ProductRow[]>(client.from('products').select('*').gt('rev', afterRev).order('rev').limit(limit)),
      afterRev, limit, catalogueProductFrom,
    );

export function createSupabaseRemote(client: SupabaseClient, userId: string): SyncRemote {
  const pull = <R>(table: string, afterRev: number, limit: number) =>
    read<R[]>(client.from(table).select('*').eq('user_id', userId).gt('rev', afterRev).order('rev').limit(limit));
  const push = async (table: string, rows: object[], id = 'id') => {
    await read(client.from(table).upsert(rows, { onConflict: `user_id,${id}` }));
  };

  return {
    pushEntries: (records) => push('drink_entries', records.map((r) => entryToRow(userId, r))),
    pushProducts: (records) => push('custom_products', records.map((r) => customProductToRow(userId, r))),
    pushRatings: (records) => push('product_ratings', records.map((r) => ratingToRow(userId, r)), 'product_id'),
    async pushPreferences(at, value) {
      await read(client.from('users').update({ display_name: value.displayName, avatar: value.avatar, edited_at: at }).eq('id', userId));
      await read(client.from('user_preferences').update(preferencesToRow(at, value)).eq('user_id', userId));
    },
    pullEntries: async (afterRev, limit) =>
      pageOf(await pull<EntryRow>('drink_entries', afterRev, limit), afterRev, limit, entryFrom),
    pullProducts: async (afterRev, limit) =>
      pageOf(await pull<CustomProductRow>('custom_products', afterRev, limit), afterRev, limit, customProductFrom),
    pullRatings: async (afterRev, limit) =>
      pageOf(await pull<RatingRow>('product_ratings', afterRev, limit), afterRev, limit, ratingFrom),
    async pullPreferences() {
      const row = await read<PreferencesRow | null>(
        client.from('user_preferences').select('*, users(display_name, avatar, badge)').eq('user_id', userId).maybeSingle(),
      );
      // Every account has this row from the moment it exists.
      if (!row) throw new SyncError('signed-out', 'account not found');
      return preferencesFrom(row);
    },
  };
}

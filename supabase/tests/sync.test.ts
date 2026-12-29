/**
 * Phones and a stranger against a real Supabase, usually the local one:
 *   npx supabase start
 *   SUPABASE_TEST_URL=http://127.0.0.1:54321 SUPABASE_TEST_KEY=<publishable key> \
 *   SUPABASE_TEST_SECRET=<secret key> npm run test:cloud
 */
import { createClient } from '@supabase/supabase-js';

import { createSupabaseRemote, pullCatalogue } from '@/cloud/supabaseRemote';
import { CATALOGUE } from '@/data/catalogue';
import { DEFAULT_PREFERENCES, type Product } from '@/domain/types';
import { EMPTY_SYNC, recordChanges } from '@/sync/changes';
import { syncOnce, type LocalData } from '@/sync/syncOnce';

import { entry } from '../../src/__tests__/fixtures';

const { SUPABASE_TEST_URL: url = '', SUPABASE_TEST_KEY: key = '', SUPABASE_TEST_SECRET: secret = '' } = process.env;
if (!url || !key || !secret) throw new Error('Set SUPABASE_TEST_URL, SUPABASE_TEST_KEY and SUPABASE_TEST_SECRET');
const password = 'correct-horse-battery';
const own: Product = {
  id: 'custom-abc', brand: 'Home', name: 'Brew', flavour: '', code: 'Br', volumeMl: 330, caffeineMg: null, defaultPriceSek: 12.5,
  imageUrl: null, art: { base: '#000000', accent: '#FFFFFF', pattern: 'dots' }, category: 'energy', active: true, isCustom: true,
  caffeineChecked: false,
};

const newClient = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

async function phone(email: string) {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  const userId = data.user.id;
  const remote = createSupabaseRemote(client, userId);
  const self = {
    client,
    userId,
    data: { entries: [], customProducts: [], ratings: [], preferences: DEFAULT_PREFERENCES, sync: EMPTY_SYNC } as LocalData,
    change(patch: Partial<LocalData>) {
      const after = { ...self.data, ...patch };
      self.data = { ...after, sync: recordChanges(self.data.sync, self.data, after, new Date().toISOString()) };
    },
    sync: () => syncOnce({ read: () => self.data, write: (patch) => void (self.data = { ...self.data, ...patch }) }, remote),
  };
  return self;
}

describe('against a real Supabase', () => {
  const run = `${Date.now()}`;
  const emails = [`ada-${run}@example.com`, `bo-${run}@example.com`];
  const admin = createClient(url, secret, { auth: { persistSession: false } });

  beforeAll(async () => {
    for (const email of emails) {
      const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) throw error;
    }
  });

  test('the catalogue on the server matches the bundled one', async () => {
    const page = await pullCatalogue(newClient())(0, 500);
    expect(page.records).toEqual(CATALOGUE);
  });

  test('two phones end up with the same data, and a stranger with none of it', async () => {
    const [one, two, stranger] = await Promise.all([phone(emails[0]), phone(emails[0]), phone(emails[1])]);
    const drink = entry('2026-12-31', { id: 'x', localTime: '23:59', consumedAt: '2026-12-31T22:59:00.000Z', caffeineMg: 181.5 });
    const homemade = entry('2026-06-01', { id: 'y', productId: own.id, price: null, caffeineMg: null });
    one.change({ entries: [drink, homemade], customProducts: [own], ratings: [{ id: own.id, stars: 4 }],
      preferences: { ...DEFAULT_PREFERENCES, displayName: 'Ada', theme: 'dark', currency: 'EUR', bedtime: null, shareToday: true } });
    expect(await one.sync()).toEqual({ refused: 0 });
    expect(one.data.sync.pending).toEqual({});
    // What comes back is exactly what was sent.
    expect(one.data.entries).toEqual([drink, homemade]);

    await two.sync();
    expect(two.data.entries).toEqual(expect.arrayContaining([drink, homemade]));
    expect(two.data.customProducts).toEqual([own]);
    expect(two.data.preferences).toMatchObject({ displayName: 'Ada', theme: 'dark', currency: 'EUR', bedtime: null, shareToday: true });
    expect(two.data.ratings).toEqual([{ id: own.id, stars: 4 }]);

    // A deletion and an edit in one batch.
    two.change({ entries: two.data.entries.filter((e) => e.id !== 'x').map((e) => ({ ...e, note: 'edited' })) });
    await two.sync();
    await one.sync();
    expect(one.data.entries).toEqual([{ ...homemade, note: 'edited' }]);

    const { data: collection } = await one.client.from('user_product_collection').select('product_id, custom_product_id, total_count');
    expect(collection).toEqual([{ product_id: null, custom_product_id: own.id, total_count: 1 }]);
    const { data: achievements } = await one.client.from('user_achievements').select('achievement_id');
    expect(achievements).toEqual([{ achievement_id: 'first-discovery' }]);

    await stranger.sync();
    expect(stranger.data.entries).toEqual([]);
    const { data: seen } = await stranger.client.from('drink_entries').select('*').eq('user_id', one.userId);
    expect(seen).toEqual([]);
  });

  test('phones saving at the same moment lose nothing and keep the count right', async () => {
    const phones = await Promise.all([1, 2, 3, 4].map(() => phone(emails[1])));
    phones.forEach((p, n) =>
      p.change({ entries: Array.from({ length: 50 }, (_, i) => entry('2026-06-01', { id: `p${n}-${i}` })) }));
    await Promise.all(phones.map((p) => p.sync()));
    await Promise.all(phones.map((p) => p.sync()));
    expect(phones.map((p) => p.data.entries.length)).toEqual([200, 200, 200, 200]);
    const { data } = await phones[0].client.from('user_product_collection').select('total_count');
    expect(data).toEqual([{ total_count: 200 }]);
  });

  test('a drink the database refuses does not hold back the others', async () => {
    const p = await phone(emails[1]);
    p.change({ entries: [entry('2026-06-01', { id: 'ok1' }), entry('2026-06-01', { id: 'bad', volumeMl: -1 }), entry('2026-06-01', { id: 'ok2' })] });
    expect(await p.sync()).toEqual({ refused: 1 });
    expect(Object.keys(p.data.sync.pending)).toEqual(['entry/bad']);
  });

  test('deleting the account removes the data and signs out the other phone', async () => {
    const [one, two] = await Promise.all([phone(emails[0]), phone(emails[0])]);
    const { error } = await one.client.rpc('delete_account');
    expect(error).toBeNull();
    two.change({ entries: [entry('2026-06-01')] });
    await expect(two.sync()).rejects.toMatchObject({ kind: 'signed-out' });
    const { count } = await admin.from('drink_entries').select('*', { count: 'exact', head: true }).eq('user_id', one.userId);
    expect(count).toBe(0);
    await expect(phone(emails[0])).rejects.toMatchObject({ code: 'invalid_credentials' });
  });
});

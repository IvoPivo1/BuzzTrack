import { DEFAULT_PREFERENCES, type DrinkEntry, type Preferences, type Product, type Rating } from '@/domain/types';
import { EMPTY_SYNC, recordChanges, type SyncState } from '@/sync/changes';
import { SyncError, type RemoteRecord, type SyncRemote } from '@/sync/remote';
import { syncOnce, type LocalData } from '@/sync/syncOnce';

import { entry } from './fixtures';

/** Follows the rules of the database: newest edit wins and every saved row gets the next number. */
class FakeServer implements SyncRemote {
  rev = 0;
  entries = new Map<string, RemoteRecord<DrinkEntry> & { rev: number }>();
  products = new Map<string, RemoteRecord<Product> & { rev: number }>();
  ratings = new Map<string, RemoteRecord<Rating> & { rev: number }>();
  preferences: { at: string; value: Preferences } = { at: '1970-01-01T00:00:00.000Z', value: DEFAULT_PREFERENCES };
  offline = false;
  refuses: string | null = null;
  largestPush = 0;
  onPush: (() => void) | null = null;

  private save<T>(table: Map<string, RemoteRecord<T> & { rev: number }>, records: readonly RemoteRecord<T>[]) {
    if (this.offline) throw new SyncError('offline');
    if (records.some((r) => r.id === this.refuses)) throw new SyncError('rejected');
    this.largestPush = Math.max(this.largestPush, records.length);
    for (const r of records) {
      const old = table.get(r.id);
      if (!old || r.at >= old.at) table.set(r.id, { ...r, rev: ++this.rev });
    }
    this.onPush?.();
  }
  private page<T>(table: Map<string, RemoteRecord<T> & { rev: number }>, after: number, limit: number) {
    if (this.offline) throw new SyncError('offline');
    const rows = [...table.values()].filter((r) => r.rev > after).sort((a, b) => a.rev - b.rev).slice(0, limit);
    return { records: rows, rev: rows.at(-1)?.rev ?? after, more: rows.length === limit };
  }
  pushEntries = async (r: readonly RemoteRecord<DrinkEntry>[]) => this.save(this.entries, r);
  pushProducts = async (r: readonly RemoteRecord<Product>[]) => this.save(this.products, r);
  pushRatings = async (r: readonly RemoteRecord<Rating>[]) => this.save(this.ratings, r);
  pullRatings = async (after: number, limit: number) => this.page(this.ratings, after, limit);
  pullEntries = async (after: number, limit: number) => this.page(this.entries, after, limit);
  pullProducts = async (after: number, limit: number) => this.page(this.products, after, limit);
  pushPreferences = async (at: string, value: Preferences) => {
    if (at >= this.preferences.at) this.preferences = { at, value };
  };
  pullPreferences = async () => this.preferences;
}

class Phone {
  data: LocalData = { entries: [], customProducts: [], ratings: [], preferences: DEFAULT_PREFERENCES, sync: EMPTY_SYNC };
  writes = 0;
  constructor(private server: FakeServer) {}
  change(patch: Partial<Omit<LocalData, 'sync'>>, time: string) {
    const after = { ...this.data, ...patch };
    this.data = { ...after, sync: recordChanges(this.data.sync, this.data, after, `2026-06-01T${time}:00.000Z`) };
  }
  edit(id: string, patch: Partial<DrinkEntry>, time: string) {
    this.change({ entries: this.data.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }, time);
  }
  remove(id: string, time: string) {
    this.change({ entries: this.data.entries.filter((e) => e.id !== id) }, time);
  }
  sync = () =>
    syncOnce(
      {
        read: () => this.data,
        write: (patch) => {
          this.writes++;
          this.data = { ...this.data, ...patch };
        },
      },
      this.server,
    );
  note = (id: string) => this.data.entries.find((e) => e.id === id)?.note;
  get pending() {
    return Object.keys((this.data.sync as SyncState).pending).length;
  }
}

const own = (id: string): Product => ({
  id, brand: 'Home', name: 'Brew', flavour: '', code: 'Br', volumeMl: 330, caffeineMg: null, defaultPriceSek: null, imageUrl: null,
  art: { base: '#000000', accent: '#FFFFFF', pattern: 'dots' }, category: 'energy', active: true, isCustom: true, caffeineChecked: false,
});

let server: FakeServer;
let a: Phone;
let b: Phone;
beforeEach(() => {
  server = new FakeServer();
  a = new Phone(server);
  b = new Phone(server);
});

test('a drink, an own product and settings reach the other phone', async () => {
  const drink = entry('2026-06-01', { note: 'hi' });
  a.change({ entries: [drink], customProducts: [own('custom-1')], preferences: { ...DEFAULT_PREFERENCES, theme: 'dark' } }, '10:00');
  await a.sync();
  await b.sync();
  expect(b.data.entries).toEqual([drink]);
  expect(b.data.customProducts).toEqual([own('custom-1')]);
  expect(b.data.preferences.theme).toBe('dark');
  expect(a.pending).toBe(0);
});

test('a rating reaches the other phone, and so does taking it back', async () => {
  a.change({ ratings: [{ id: 'monster-original-green-500', stars: 4 }] }, '10:00');
  await a.sync();
  await b.sync();
  expect(b.data.ratings).toEqual([{ id: 'monster-original-green-500', stars: 4 }]);
  b.change({ ratings: [] }, '11:00');
  await b.sync();
  await a.sync();
  expect(a.data.ratings).toEqual([]);
  expect(a.pending + b.pending).toBe(0);
});

test('a deletion reaches the other phone', async () => {
  a.change({ entries: [entry('2026-06-01', { id: 'x' })] }, '10:00');
  await a.sync();
  await b.sync();
  b.remove('x', '11:00');
  await b.sync();
  await a.sync();
  expect(a.data.entries).toEqual([]);
});

test('undoing a synced deletion brings the drink back', async () => {
  const drink = entry('2026-06-01', { id: 'x' });
  a.change({ entries: [drink] }, '10:00');
  await a.sync();
  a.remove('x', '10:01');
  await a.sync();
  a.change({ entries: [drink] }, '10:01');
  await a.sync();
  await b.sync();
  expect(b.data.entries).toEqual([drink]);
});

test('the newest edit wins when an older one arrives later', async () => {
  a.change({ entries: [entry('2026-06-01', { id: 'x' })] }, '10:00');
  await a.sync();
  await b.sync();
  a.edit('x', { note: 'older' }, '11:00');
  b.edit('x', { note: 'newer' }, '12:00');
  await b.sync();
  await a.sync();
  await b.sync();
  expect([a.note('x'), b.note('x')]).toEqual(['newer', 'newer']);
});

test('a phone with a slow clock can still change what it has just seen', async () => {
  a.change({ entries: [entry('2026-06-01', { id: 'x' })] }, '12:00');
  await a.sync();
  await b.sync();
  b.edit('x', { note: 'mine' }, '09:00');
  await b.sync();
  await a.sync();
  expect(a.note('x')).toBe('mine');
});

test('changes made offline are kept and sent later', async () => {
  server.offline = true;
  a.change({ entries: [entry('2026-06-01', { id: 'x' })] }, '10:00');
  await expect(a.sync()).rejects.toMatchObject({ kind: 'offline' });
  expect(a.pending).toBe(1);
  server.offline = false;
  await a.sync();
  expect(server.entries.has('x')).toBe(true);
});

test('an edit made while sending is not lost', async () => {
  a.change({ entries: [entry('2026-06-01', { id: 'x' })] }, '10:00');
  server.onPush = () => {
    server.onPush = null;
    a.edit('x', { note: 'during' }, '10:05');
  };
  await a.sync();
  expect(a.note('x')).toBe('during');
  expect(a.pending).toBe(1);
  await a.sync();
  expect(server.entries.get('x')?.value?.note).toBe('during');
});

test('sample drinks never leave the phone', async () => {
  a.change({ entries: [entry('2026-06-01', { isSample: true })] }, '10:00');
  await a.sync();
  expect(server.entries.size).toBe(0);
  expect(a.pending).toBe(0);
});

test('a drink added and removed before syncing leaves nothing behind on other phones', async () => {
  a.change({ entries: [entry('2026-06-01', { id: 'x' })] }, '10:00');
  a.remove('x', '10:01');
  await a.sync();
  await b.sync();
  expect(b.data.entries).toEqual([]);
});

test('one refused drink does not stop the others', async () => {
  a.change({ entries: ['p', 'q', 'bad', 'r', 's'].map((id) => entry('2026-06-01', { id })) }, '10:00');
  server.refuses = 'bad';
  const result = await a.sync();
  expect(result.refused).toBe(1);
  expect([...server.entries.keys()].sort()).toEqual(['p', 'q', 'r', 's']);
  expect(a.pending).toBe(1);
});

test('a long history is sent and fetched in parts', async () => {
  const many = Array.from({ length: 1203 }, (_, i) => entry('2026-06-01', { id: `n${i}` }));
  a.change({ entries: many }, '10:00');
  await a.sync();
  await b.sync();
  expect(server.largestPush).toBeLessThanOrEqual(200);
  expect(b.data.entries).toHaveLength(1203);
});

test('syncing again with nothing new changes nothing on screen', async () => {
  a.change({ entries: [entry('2026-06-01')], customProducts: [own('custom-1')] }, '10:00');
  await a.sync();
  await a.sync();
  const { entries, customProducts, preferences } = a.data;
  a.writes = 0;
  await a.sync();
  expect(a.writes).toBe(0);
  expect(a.data.entries).toBe(entries);
  expect(a.data.customProducts).toBe(customProducts);
  expect(a.data.preferences).toBe(preferences);
});

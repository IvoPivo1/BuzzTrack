import AsyncStorage from '@react-native-async-storage/async-storage';

import { adoptGuestData } from '@/data/adoptGuestData';
import { CATALOGUE } from '@/data/catalogue';
import { loadCatalogue, refreshCatalogue } from '@/data/catalogueCache';
import { createLocalRepository } from '@/data/localRepository';
import { DEFAULT_PREFERENCES } from '@/domain/types';
import { EMPTY_SYNC } from '@/sync/changes';

import { entry } from './fixtures';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const guest = createLocalRepository(null);
const ada = createLocalRepository('ada');
const NOW = '2026-06-01T10:00:00.000Z';
beforeEach(() => AsyncStorage.clear());

test('accounts on the same phone do not see each other or the guest log', async () => {
  await ada.saveEntries([entry('2026-06-01')], ['2026']);
  expect(await guest.loadEntries()).toEqual([]);
  expect(await createLocalRepository('ad').loadEntries()).toEqual([]);
  expect(await ada.loadEntries()).toHaveLength(1);
});

test('clearing one account leaves the others', async () => {
  await ada.saveEntries([entry('2026-06-01')], ['2026']);
  await guest.saveEntries([entry('2026-06-01')], ['2026']);
  await guest.clear();
  expect(await guest.loadEntries()).toEqual([]);
  expect(await ada.loadEntries()).toHaveLength(1);
});

test('drinks logged before signing in move to the account and wait to be sent', async () => {
  const mine = entry('2026-06-01', { id: 'mine' });
  await guest.saveEntries([mine, entry('2026-06-01', { id: 'sample', isSample: true })], ['2026']);
  await ada.saveEntries([entry('2025-12-31', { id: 'old' })], ['2025']);
  await adoptGuestData(guest, ada, NOW);
  expect((await ada.loadEntries()).map((e) => e.id).sort()).toEqual(['mine', 'old']);
  expect(Object.keys((await ada.loadSync()).pending)).toEqual(['entry/mine']);
  expect(await guest.loadEntries()).toEqual([]);
});

test('settings from before signing in never replace settings saved in the account', async () => {
  await guest.savePreferences({ ...DEFAULT_PREFERENCES, theme: 'dark' });
  await adoptGuestData(guest, ada, NOW);
  expect((await ada.loadPreferences()).theme).toBe('dark');
  // Newer than the untouched row a new account starts with, older than any real change.
  expect((await ada.loadSync()).pending['preferences/preferences'].at).toBe('1970-01-01T00:00:00.001Z');
});

test('signing in with nothing on the phone queues nothing', async () => {
  await adoptGuestData(guest, ada, NOW);
  expect(await ada.loadSync()).toEqual(EMPTY_SYNC);
});

test('the catalogue starts from the bundled list and keeps what the server adds or changes', async () => {
  expect(await loadCatalogue()).toEqual(CATALOGUE);
  const changed = { ...CATALOGUE[3], caffeineMg: 1 };
  const added = { ...CATALOGUE[0], id: 'new-one' };
  const pull = jest.fn(async (after: number) => ({ records: after < 9 ? [changed, added] : [], rev: 9, more: false }));
  const updated = await refreshCatalogue(pull);
  expect(updated?.[3]).toEqual(changed);
  expect(updated).toHaveLength(CATALOGUE.length + 1);
  expect(await loadCatalogue()).toEqual(updated);
  expect(await refreshCatalogue(pull)).toBeNull();
  expect(pull).toHaveBeenLastCalledWith(9, expect.any(Number));
});

import AsyncStorage from '@react-native-async-storage/async-storage';

import { yearOf } from '@/domain/dates';
import { DEFAULT_PREFERENCES, type DrinkEntry, type Preferences, type Product } from '@/domain/types';
import { EMPTY_SYNC, type SyncState } from '@/sync/changes';

import type { Repository } from './repository';
import { readJson, writeJson } from './storage';

const ROOT = 'buzztrack/v1/';
const STARTED = `${ROOT}started`;

/**
 * Entries are stored one key per year. Logging a drink then rewrites a single
 * year, and no value grows past Android's 2 MB row limit.
 *
 * `accountId` is null for drinks logged without an account. Each account has its own keys,
 * so two people can use one phone without mixing their logs.
 */
export function createLocalRepository(accountId: string | null): Repository {
  const prefix = accountId === null ? ROOT : `${ROOT}account/${accountId}/`;
  const ENTRIES = `${prefix}entries/`;
  const CUSTOM = `${prefix}custom-products`;
  const PREFERENCES = `${prefix}preferences`;
  const SYNC = `${prefix}sync`;
  const entryKeys = async () => (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(ENTRIES));

  return {
    loadCustomProducts: () => readJson<Product[]>(CUSTOM, []),
    saveCustomProducts: (products) => writeJson(CUSTOM, products),

    async loadEntries() {
      const years = await Promise.all((await entryKeys()).map((k) => readJson<DrinkEntry[]>(k, [])));
      return years.flat();
    },

    async saveEntries(entries, changedYears) {
      for (const year of changedYears) {
        const items = entries.filter((e) => yearOf(e.localDate) === year);
        if (items.length === 0) await AsyncStorage.removeItem(ENTRIES + year);
        else await writeJson(ENTRIES + year, items);
      }
    },

    loadPreferences: async () => ({ ...DEFAULT_PREFERENCES, ...(await readJson<Partial<Preferences>>(PREFERENCES, {})) }),
    savePreferences: (preferences) => writeJson(PREFERENCES, preferences),
    loadSync: () => readJson<SyncState>(SYNC, EMPTY_SYNC),
    saveSync: (sync) => writeJson(SYNC, sync),
    clear: async () => AsyncStorage.multiRemove([...(await entryKeys()), CUSTOM, PREFERENCES, SYNC]),
  };
}

/** True until the sample log has been offered once on this phone. */
export const isFirstRun = async () => (await AsyncStorage.getItem(STARTED)) === null;
export const markStarted = () => AsyncStorage.setItem(STARTED, '1');

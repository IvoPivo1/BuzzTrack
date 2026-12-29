import AsyncStorage from '@react-native-async-storage/async-storage';

import { yearOf } from '@/domain/dates';
import { DEFAULT_PREFERENCES, type DrinkEntry, type Preferences, type Product, type Rating } from '@/domain/types';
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
  const RATINGS = `${prefix}ratings`;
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

    loadRatings: () => readJson<Rating[]>(RATINGS, []),
    saveRatings: (ratings) => writeJson(RATINGS, ratings),

    loadPreferences: async () => ({ ...DEFAULT_PREFERENCES, ...(await readJson<Partial<Preferences>>(PREFERENCES, {})) }),
    savePreferences: (preferences) => writeJson(PREFERENCES, preferences),
    // A phone updated from version 1.0 has a state without the newer counters.
    loadSync: async () => ({ ...EMPTY_SYNC, ...(await readJson<Partial<SyncState>>(SYNC, {})) }),
    saveSync: (sync) => writeJson(SYNC, sync),
    clear: async () => AsyncStorage.multiRemove([...(await entryKeys()), CUSTOM, RATINGS, PREFERENCES, SYNC]),
  };
}

/** True until the sample log has been offered once on this phone. */
export const isFirstRun = async () => (await AsyncStorage.getItem(STARTED)) === null;
export const markStarted = () => AsyncStorage.setItem(STARTED, '1');

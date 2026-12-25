import AsyncStorage from '@react-native-async-storage/async-storage';

import { yearOf } from '@/domain/dates';
import { DEFAULT_PREFERENCES, type DrinkEntry, type Preferences, type Product } from '@/domain/types';

import { CATALOGUE } from './catalogue';
import type { Repository } from './repository';

const PREFIX = 'buzztrack/v1/';
const ENTRIES = `${PREFIX}entries/`;
const CUSTOM = `${PREFIX}custom-products`;
const PREFERENCES = `${PREFIX}preferences`;
const STARTED = `${PREFIX}started`;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  const text = await AsyncStorage.getItem(key);
  return text === null ? fallback : (JSON.parse(text) as T);
}

const writeJson = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value));

/**
 * Entries are stored one key per year. Logging a drink then rewrites a single
 * year, and no value grows past Android's 2 MB row limit.
 */
export const localRepository: Repository = {
  loadCatalogue: async () => [...CATALOGUE],
  loadCustomProducts: () => readJson<Product[]>(CUSTOM, []),
  saveCustomProducts: (products) => writeJson(CUSTOM, products),

  async loadEntries() {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(ENTRIES));
    const years = await Promise.all(keys.map((k) => readJson<DrinkEntry[]>(k, [])));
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
  isFirstRun: async () => (await AsyncStorage.getItem(STARTED)) === null,
  markStarted: () => AsyncStorage.setItem(STARTED, '1'),
};

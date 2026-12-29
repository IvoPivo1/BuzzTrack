import { yearOf } from '@/domain/dates';
import { DEFAULT_PREFERENCES, type Preferences } from '@/domain/types';
import { changeKey, PREFERENCES_ID, recordChanges } from '@/sync/changes';

import type { Repository } from './repository';

/** Just after the date on the untouched settings row a new account starts with. */
const BEFORE_ANY_REAL_CHANGE = new Date(1).toISOString();

/**
 * Moves what was logged without an account into the account that just signed in. Sample
 * drinks are dropped. The guest copy is cleared last, so stopping halfway loses nothing
 * and running it again adds nothing twice.
 */
export async function adoptGuestData(guest: Repository, account: Repository, now: string): Promise<void> {
  const [guestEntries, guestProducts, guestRatings, guestPreferences] = await Promise.all([
    guest.loadEntries(), guest.loadCustomProducts(), guest.loadRatings(), guest.loadPreferences(),
  ]);
  const drinks = guestEntries.filter((e) => !e.isSample);
  const keys = Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[];
  const hasSettings = keys.some((k) => guestPreferences[k] !== DEFAULT_PREFERENCES[k]);

  if (drinks.length > 0 || guestProducts.length > 0 || guestRatings.length > 0 || hasSettings) {
    const [entries, customProducts, ratings, preferences, sync] = await Promise.all([
      account.loadEntries(), account.loadCustomProducts(), account.loadRatings(), account.loadPreferences(), account.loadSync(),
    ]);
    const before = { entries, customProducts, ratings, preferences };
    const rated = new Set(ratings.map((r) => r.id));
    const known = new Set([...entries, ...customProducts].map((r) => r.id));
    const after = {
      entries: [...entries, ...drinks.filter((e) => !known.has(e.id))],
      customProducts: [...customProducts, ...guestProducts.filter((p) => !known.has(p.id))],
      ratings: [...ratings, ...guestRatings.filter((r) => !rated.has(r.id))],
      preferences,
    };
    let next = recordChanges(sync, before, after, now);
    // Only an account that has never been on this phone can take the guest's settings.
    const takeSettings = hasSettings && sync.entryRev === 0 && sync.productRev === 0;
    if (takeSettings) {
      const key = changeKey('preferences', PREFERENCES_ID);
      const change = { kind: 'preferences', id: PREFERENCES_ID, at: BEFORE_ANY_REAL_CHANGE, deleted: false } as const;
      next = { ...next, pending: { ...next.pending, [key]: change } };
    }
    await account.saveSync(next);
    await account.saveCustomProducts(after.customProducts);
    await account.saveRatings(after.ratings);
    await account.saveEntries(after.entries, [...new Set(drinks.map((e) => yearOf(e.localDate)))]);
    if (takeSettings) await account.savePreferences(guestPreferences);
  }
  await guest.clear();
}

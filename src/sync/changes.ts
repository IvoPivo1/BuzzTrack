import type { DrinkEntry, Preferences, Product, Rating } from '@/domain/types';

export type RecordKind = 'entry' | 'product' | 'rating' | 'preferences';

/** A record the account doesn't have yet. Its content is read from the log when it is sent. */
export interface PendingChange {
  kind: RecordKind;
  id: string;
  /** When it was changed, UTC. The newest change to a record wins on every phone. */
  at: string;
  deleted: boolean;
}

export interface SyncState {
  pending: Readonly<Record<string, PendingChange>>;
  /** Latest time seen here or from the account. */
  clock: string;
  /** Number of the last change fetched from the account. */
  entryRev: number;
  productRev: number;
  ratingRev: number;
}

const EPOCH = new Date(0).toISOString();
export const EMPTY_SYNC: SyncState = { pending: {}, clock: EPOCH, entryRev: 0, productRev: 0, ratingRev: 0 };

/** The parts of the app's data that belong to an account. */
export interface AccountData {
  entries: readonly DrinkEntry[];
  customProducts: readonly Product[];
  ratings: readonly Rating[];
  preferences: Preferences;
}

export const changeKey = (kind: RecordKind, id: string) => `${kind}/${id}`;
export const PREFERENCES_ID = 'preferences';

/**
 * Time for a new change. Always later than anything seen so far, so a phone with a slow
 * clock can still change a record that another phone just saved.
 */
function nextTime(clock: string, now: string): string {
  return now > clock ? now : new Date(Date.parse(clock) + 1).toISOString();
}

function diff<T extends { id: string }>(kind: RecordKind, before: readonly T[], after: readonly T[], at: string) {
  if (before === after) return [];
  const old = new Map(before.map((r) => [r.id, r]));
  const changes: PendingChange[] = [];
  for (const record of after) {
    if (old.get(record.id) !== record) changes.push({ kind, id: record.id, at, deleted: false });
    old.delete(record.id);
  }
  for (const id of old.keys()) changes.push({ kind, id, at, deleted: true });
  return changes;
}

/** Notes what differs between two versions of the data, so it can be sent to the account. */
export function recordChanges(state: SyncState, before: AccountData, after: AccountData, now: string): SyncState {
  const at = nextTime(state.clock, now);
  const real = (entries: readonly DrinkEntry[]) => entries.filter((e) => !e.isSample);
  const changes = [
    ...(before.entries === after.entries ? [] : diff('entry', real(before.entries), real(after.entries), at)),
    ...diff('product', before.customProducts, after.customProducts, at),
    ...diff('rating', before.ratings, after.ratings, at),
    ...(before.preferences === after.preferences
      ? []
      : [{ kind: 'preferences', id: PREFERENCES_ID, at, deleted: false } as const]),
  ];
  if (changes.length === 0) return state;
  const pending = { ...state.pending };
  for (const change of changes) pending[changeKey(change.kind, change.id)] = change;
  return { ...state, clock: at, pending };
}

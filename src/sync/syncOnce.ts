import type { DrinkEntry, Product, Rating } from '@/domain/types';

import {
  changeKey, PREFERENCES_ID, type AccountData, type PendingChange, type RecordKind, type SyncState,
} from './changes';
import { SyncError, type RemotePage, type RemoteRecord, type SyncRemote } from './remote';

export interface LocalData extends AccountData {
  sync: SyncState;
}

/** Access to the live data. Reads must be fresh: the user can keep logging while a sync runs. */
export interface SyncHost {
  read(): LocalData;
  write(patch: Partial<LocalData>): void;
}

const PUSH_SIZE = 200;
const PULL_SIZE = 500;

function sameValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((k) => k in b && sameValue((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
  );
}

/** Applies fetched records. A change still waiting on this phone stays unless the fetched one is newer. */
function merge<T extends { id: string }>(
  kind: RecordKind,
  list: readonly T[],
  records: readonly RemoteRecord<T>[],
  sync: SyncState,
): { list: readonly T[]; sync: SyncState } {
  const byId = new Map(list.map((r) => [r.id, r]));
  const pending = { ...sync.pending };
  let { clock } = sync;
  let changed = false;
  let settled = false;
  for (const { id, at, value } of records) {
    if (at > clock) clock = at;
    const key = changeKey(kind, id);
    if (pending[key] && pending[key].at > at) continue;
    if (pending[key]) {
      delete pending[key];
      settled = true;
    }
    const current = byId.get(id);
    if (value === null) {
      changed = byId.delete(id) || changed;
    } else if (!current || !sameValue(current, value)) {
      byId.set(id, value);
      changed = true;
    }
  }
  return { list: changed ? [...byId.values()] : list, sync: settled || clock !== sync.clock ? { ...sync, pending, clock } : sync };
}

/** Sends what is waiting, then fetches what other phones saved. Throws a SyncError when it can't finish. */
export async function syncOnce(host: SyncHost, remote: SyncRemote): Promise<{ refused: number }> {
  let refused = 0;

  const markSent = (sent: readonly PendingChange[]) => {
    const { sync } = host.read();
    const pending = { ...sync.pending };
    for (const change of sent) {
      const key = changeKey(change.kind, change.id);
      // Changed again while it was being sent: the newer version still has to go.
      if (pending[key]?.at === change.at) delete pending[key];
    }
    host.write({ sync: { ...sync, pending } });
  };

  async function sendBatch<T>(
    batch: { change: PendingChange; record: RemoteRecord<T> }[],
    send: (records: RemoteRecord<T>[]) => Promise<void>,
  ): Promise<void> {
    if (batch.length === 0) return;
    try {
      await send(batch.map((b) => b.record));
    } catch (error) {
      if (!(error instanceof SyncError) || error.kind !== 'rejected') throw error;
      if (batch.length === 1) {
        refused++;
        return;
      }
      // Narrow it down, so one bad record can't hold back the rest.
      const middle = Math.ceil(batch.length / 2);
      await sendBatch(batch.slice(0, middle), send);
      await sendBatch(batch.slice(middle), send);
      return;
    }
    markSent(batch.map((b) => b.change));
  }

  async function sendAll<T extends { id: string }>(
    kind: RecordKind,
    list: readonly T[],
    send: (records: RemoteRecord<T>[]) => Promise<void>,
  ) {
    const changes = Object.values(host.read().sync.pending).filter((c) => c.kind === kind);
    if (changes.length === 0) return;
    const byId = new Map(list.map((r) => [r.id, r]));
    const batch = changes.map((change) => ({
      change,
      record: { id: change.id, at: change.at, value: change.deleted ? null : (byId.get(change.id) ?? null) },
    }));
    for (let i = 0; i < batch.length; i += PUSH_SIZE) await sendBatch(batch.slice(i, i + PUSH_SIZE), send);
  }

  async function fetchAll<T>(
    pull: (afterRev: number, limit: number) => Promise<RemotePage<T>>,
    rev: () => number,
    apply: (page: RemotePage<T>) => void,
  ) {
    for (;;) {
      const page = await pull(rev(), PULL_SIZE);
      if (page.records.length > 0) apply(page);
      if (!page.more) return;
    }
  }

  // Own drinks go first, because entries refer to them.
  await sendAll<Product>('product', host.read().customProducts, (r) => remote.pushProducts(r));
  await sendAll<DrinkEntry>('entry', host.read().entries, (r) => remote.pushEntries(r));
  await sendAll<Rating>('rating', host.read().ratings, (r) => remote.pushRatings(r));
  const settings = host.read().sync.pending[changeKey('preferences', PREFERENCES_ID)];
  if (settings) {
    await remote.pushPreferences(settings.at, host.read().preferences);
    markSent([settings]);
  }

  await fetchAll(
    (rev, limit) => remote.pullProducts(rev, limit),
    () => host.read().sync.productRev,
    (page) => {
      const { customProducts, sync } = host.read();
      const merged = merge('product', customProducts, page.records, sync);
      host.write({ customProducts: merged.list, sync: { ...merged.sync, productRev: page.rev } });
    },
  );
  await fetchAll(
    (rev, limit) => remote.pullEntries(rev, limit),
    () => host.read().sync.entryRev,
    (page) => {
      const { entries, sync } = host.read();
      const merged = merge('entry', entries, page.records, sync);
      host.write({ entries: merged.list, sync: { ...merged.sync, entryRev: page.rev } });
    },
  );
  await fetchAll(
    (rev, limit) => remote.pullRatings(rev, limit),
    () => host.read().sync.ratingRev,
    (page) => {
      const { ratings, sync } = host.read();
      const merged = merge('rating', ratings, page.records, sync);
      host.write({ ratings: merged.list, sync: { ...merged.sync, ratingRev: page.rev } });
    },
  );
  const { at, value } = await remote.pullPreferences();
  const { preferences, sync } = host.read();
  const current = [{ id: PREFERENCES_ID, preferences }];
  const merged = merge('preferences', current, [{ id: PREFERENCES_ID, at, value: { id: PREFERENCES_ID, preferences: value } }], sync);
  if (merged.list !== current || merged.sync !== sync) {
    host.write({ preferences: merged.list[0].preferences, sync: merged.sync });
  }

  return { refused };
}

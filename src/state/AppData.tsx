import {
  createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren,
} from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/cloud/client';
import { createSupabaseRemote, pullCatalogue } from '@/cloud/supabaseRemote';
import { adoptGuestData } from '@/data/adoptGuestData';
import { loadCatalogue, refreshCatalogue } from '@/data/catalogueCache';
import { createLocalRepository, isFirstRun, markStarted } from '@/data/localRepository';
import type { Repository } from '@/data/repository';
import { createSampleEntries } from '@/data/sampleEntries';
import { toDateKey, toInstant, toTimeKey } from '@/domain/dates';
import { snapshotOf } from '@/domain/products';
import { inCurrency } from '@/domain/stats';
import { DEFAULT_PREFERENCES, type Currency, type DrinkEntry, type Preferences, type Product, type Rating } from '@/domain/types';

import { EMPTY_SYNC, recordChanges, type SyncState } from '@/sync/changes';
import { SyncError } from '@/sync/remote';
import { syncOnce } from '@/sync/syncOnce';

import { useAccount } from './Account';
import { changedYears, createEntry, sortEntries, type DrinkDraft } from './entryActions';
import { useToast } from './Toast';

type Status = 'loading' | 'ready' | 'error';

export interface SyncStatus {
  phase: 'idle' | 'syncing' | 'done' | 'offline' | 'failed';
  /** Changes on this phone that the account doesn't have yet. */
  waiting: number;
  /** Drinks the account would not accept. They stay on this phone. */
  refused: number;
  /** True while an account's drinks are being fetched to this phone for the first time. */
  restoring: boolean;
}

interface AppData {
  status: Status;
  retry: () => void;
  /** Shared catalogue only. */
  catalogue: readonly Product[];
  customProducts: readonly Product[];
  /** Catalogue and custom products together, custom first. */
  products: readonly Product[];
  /** Newest first. */
  entries: readonly DrinkEntry[];
  /** The same drinks for sums of money: a price in another currency than the chosen one counts as no price. */
  priced: readonly DrinkEntry[];
  ratings: readonly Rating[];
  preferences: Preferences;
  hasSampleData: boolean;
  logDrink: (product: Product, draft: DrinkDraft) => DrinkEntry;
  updateEntry: (id: string, draft: DrinkDraft, product?: Product) => void;
  deleteEntry: (id: string) => void;
  restoreEntry: (entry: DrinkEntry) => void;
  saveCustomProduct: (product: Product) => void;
  deleteCustomProduct: (id: string) => void;
  /** 1 to 5, or null to take the rating back. */
  rateDrink: (productId: string, stars: number | null) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  /** Corrects the currency of prices that were already logged. The amounts stay as they are. */
  relabelPrices: (from: Currency, to: Currency) => void;
  loadSampleData: () => void;
  clearSampleData: () => void;
  deleteAllData: () => void;
  sync: SyncStatus;
  syncNow: () => Promise<void>;
  /** Signs out and removes the account's drinks from this phone. Refuses while changes are waiting, unless forced. */
  leaveAccount: (force: boolean) => Promise<'left' | 'unsaved'>;
  /** Deletes the account and everything in it, everywhere. Returns false when that failed. */
  deleteAccount: () => Promise<boolean>;
}

const Context = createContext<AppData | null>(null);

export function useAppData(): AppData {
  const value = use(Context);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider');
  return value;
}

interface Snapshot {
  catalogue: readonly Product[];
  customProducts: readonly Product[];
  entries: readonly DrinkEntry[];
  ratings: readonly Rating[];
  preferences: Preferences;
  sync: SyncState;
}

const EMPTY: Snapshot = {
  catalogue: [], customProducts: [], entries: [], ratings: [], preferences: DEFAULT_PREFERENCES, sync: EMPTY_SYNC,
};

/** Whose data is open, and where this phone keeps it. A new object for every sign-in and sign-out. */
interface Scope {
  accountId: string | null;
  repository: Repository;
}

const SYNC_EVERY_MS = 60_000;
/** Lets a burst of changes, like logging and editing, go out together. */
const SYNC_AFTER_CHANGE_MS = 1_500;
const LEAVE_WAIT_MS = 8_000;

async function openScope(accountId: string | null): Promise<{ scope: Scope; snapshot: Snapshot }> {
  const repository = createLocalRepository(accountId);
  if (accountId !== null) await adoptGuestData(createLocalRepository(null), repository, new Date().toISOString());
  const [catalogue, customProducts, stored, ratings, preferences, sync, firstRun] = await Promise.all([
    loadCatalogue(), repository.loadCustomProducts(), repository.loadEntries(), repository.loadRatings(), repository.loadPreferences(),
    repository.loadSync(), isFirstRun(),
  ]);
  let entries = stored;
  if (firstRun) {
    if (accountId === null && stored.length === 0) {
      const now = new Date();
      entries = createSampleEntries(catalogue, toDateKey(now), toTimeKey(now));
      await repository.saveEntries(entries, changedYears([], entries));
    }
    await markStarted();
  }
  return { scope: { accountId, repository }, snapshot: { catalogue, customProducts, ratings, preferences, sync, entries: sortEntries(entries) } };
}

export function AppDataProvider({ children }: PropsWithChildren) {
  const { showToast } = useToast();
  const { ready: accountReady, account, signOut } = useAccount();
  const accountId = account?.id ?? null;
  const [status, setStatus] = useState<Status>('loading');
  const [data, setData] = useState<Snapshot>(EMPTY);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<{ phase: SyncStatus['phase']; refused: number }>({ phase: 'idle', refused: 0 });
  /** Latest data, so two quick taps never build on a stale copy. */
  const latest = useRef<Snapshot>(EMPTY);
  const scope = useRef<Scope | null>(null);
  /** Writes run one after another, in the order the user made them. */
  const queue = useRef<Promise<void>>(Promise.resolve());
  const running = useRef<Promise<void> | null>(null);
  const soon = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Shows a change at once and saves it in the background. */
  const apply = useCallback(
    (patch: Partial<Snapshot>, from: 'user' | 'account') => {
      const open = scope.current;
      if (!open) return;
      const { repository } = open;
      const before = latest.current;
      const after = { ...before, ...patch };
      if (after.entries !== before.entries) after.entries = sortEntries(after.entries);
      if (from === 'user' && open.accountId !== null) {
        after.sync = recordChanges(before.sync, before, after, new Date().toISOString());
      }
      latest.current = after;
      setData(after);
      const syncChanged = after.sync !== before.sync;
      queue.current = queue.current
        .then(async () => {
          // If the app is stopped halfway, a change must still be sent and a fetched page must
          // be fetched again. So the note of a user's change is saved first, and the place in
          // the account's history last.
          if (syncChanged && from === 'user') await repository.saveSync(after.sync);
          if (after.customProducts !== before.customProducts) await repository.saveCustomProducts(after.customProducts);
          if (after.entries !== before.entries) await repository.saveEntries(after.entries, changedYears(before.entries, after.entries));
          if (after.ratings !== before.ratings) await repository.saveRatings(after.ratings);
          if (after.preferences !== before.preferences) await repository.savePreferences(after.preferences);
          if (syncChanged && from === 'account') await repository.saveSync(after.sync);
        })
        .catch(() => {
          showToast({ text: "That change couldn't be saved on this phone. Check its free storage, then try again." });
        });
    },
    [showToast],
  );

  /** One sync at a time. A second request joins the one that is running. */
  const syncNow = useCallback((): Promise<void> => {
    const open = scope.current;
    const client = supabase;
    if (!client || !open || open.accountId === null) return Promise.resolve();
    if (running.current) return running.current;
    const userId = open.accountId;
    const isOpen = () => scope.current === open;

    const run = async () => {
      setProgress((p) => ({ ...p, phase: 'syncing' }));
      try {
        const { data: auth, error } = await client.auth.getSession();
        if (error) throw new SyncError('offline', error.message);
        if (auth.session?.user.id !== userId) throw new SyncError('signed-out');
        const { refused } = await syncOnce(
          {
            read: () => {
              if (!isOpen()) throw new SyncError('failed', 'account changed');
              return latest.current;
            },
            write: (patch) => {
              if (!isOpen()) throw new SyncError('failed', 'account changed');
              apply(patch, 'account');
            },
          },
          createSupabaseRemote(client, userId),
        );
        if (isOpen()) setProgress({ phase: 'done', refused });
      } catch (error) {
        if (!isOpen()) return;
        const kind = error instanceof SyncError ? error.kind : 'failed';
        if (kind !== 'signed-out') {
          setProgress((p) => ({ ...p, phase: kind === 'offline' ? 'offline' : 'failed' }));
          return;
        }
        const { error: gone } = await client.auth.getUser();
        if (!isOpen()) return;
        if (gone?.code === 'user_not_found') {
          scope.current = null;
          await queue.current;
          await open.repository.clear();
          showToast({ text: 'This account was deleted', detail: 'Its drinks were removed from this phone' });
        } else {
          showToast({ text: 'You were signed out', detail: 'Sign in again to see your drinks and keep them in sync' });
        }
        await signOut();
      }
    };
    running.current = run().finally(() => {
      running.current = null;
    });
    return running.current;
  }, [apply, showToast, signOut]);

  useEffect(() => {
    if (!accountReady) return;
    let cancelled = false;
    // Finish saving for whoever was here before opening someone else's data.
    queue.current
      .then(() => openScope(accountId))
      .then(
        async (opened) => {
          if (cancelled) return;
          scope.current = opened.scope;
          latest.current = opened.snapshot;
          setData(opened.snapshot);
          setProgress({ phase: accountId === null ? 'idle' : 'syncing', refused: 0 });
          setStatus('ready');
          // A sync for the previous account may still be stopping.
          await running.current;
          if (!cancelled) await syncNow();
        },
        () => !cancelled && setStatus('error'),
      );
    return () => {
      cancelled = true;
    };
  }, [accountReady, accountId, attempt, syncNow]);

  useEffect(() => {
    if (accountId === null) return;
    const timer = setInterval(() => AppState.currentState === 'active' && syncNow(), SYNC_EVERY_MS);
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && syncNow());
    return () => {
      clearInterval(timer);
      clearTimeout(soon.current);
      subscription.remove();
    };
  }, [accountId, syncNow]);

  useEffect(() => {
    if (status !== 'ready' || !supabase) return;
    // The catalogue on this phone is complete, so without a connection nothing is missing.
    refreshCatalogue(pullCatalogue(supabase)).then(
      (catalogue) => {
        if (!catalogue) return;
        latest.current = { ...latest.current, catalogue };
        setData(latest.current);
      },
      () => undefined,
    );
  }, [status]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  const commit = useCallback(
    (patch: Partial<Snapshot>) => {
      apply(patch, 'user');
      if (!scope.current?.accountId) return;
      clearTimeout(soon.current);
      soon.current = setTimeout(async () => {
        // A running sync may already have passed this change.
        await running.current;
        await syncNow();
      }, SYNC_AFTER_CHANGE_MS);
    },
    [apply, syncNow],
  );

  const leaveAccount = useCallback(
    async (force: boolean) => {
      const waiting = () => Object.keys(latest.current.sync.pending).length;
      if (!force) {
        const timeout = new Promise<void>((resolve) => setTimeout(resolve, LEAVE_WAIT_MS));
        await Promise.race([Promise.resolve(running.current).then(syncNow), timeout]);
        if (waiting() > 0) return 'unsaved' as const;
      }
      const open = scope.current;
      scope.current = null;
      await queue.current;
      await open?.repository.clear();
      await signOut();
      return 'left' as const;
    },
    [signOut, syncNow],
  );

  const deleteAccount = useCallback(async () => {
    const result = await supabase?.rpc('delete_account');
    if (!result || result.error) return false;
    await leaveAccount(true);
    return true;
  }, [leaveAccount]);

  const actions = useMemo(() => {
    const setEntries = (entries: DrinkEntry[]) => commit({ entries });
    return {
      logDrink(product: Product, draft: DrinkDraft) {
        const entry = createEntry(product, draft, latest.current.preferences.currency);
        setEntries([entry, ...latest.current.entries]);
        return entry;
      },
      updateEntry(id: string, draft: DrinkDraft, product?: Product) {
        setEntries(
          latest.current.entries.map((e) => {
            if (e.id !== id) return e;
            const moved = e.localDate !== draft.localDate || e.localTime !== draft.localTime;
            return {
              ...e,
              ...draft,
              ...(product ? { productId: product.id, product: snapshotOf(product) } : null),
              // A price added to a drink without one is in today's currency.
              currency: e.price === null ? latest.current.preferences.currency : e.currency,
              consumedAt: moved ? toInstant(draft.localDate, draft.localTime) : e.consumedAt,
            };
          }),
        );
      },
      deleteEntry: (id: string) => setEntries(latest.current.entries.filter((e) => e.id !== id)),
      restoreEntry: (entry: DrinkEntry) => setEntries([entry, ...latest.current.entries]),

      saveCustomProduct(product: Product) {
        const others = latest.current.customProducts.filter((p) => p.id !== product.id);
        commit({ customProducts: [product, ...others] });
      },
      /** Past entries keep their own copy of the name and values. */
      deleteCustomProduct(id: string) {
        const { customProducts, entries, ratings, preferences } = latest.current;
        commit({
          ratings: ratings.some((r) => r.id === id) ? ratings.filter((r) => r.id !== id) : ratings,
          customProducts: customProducts.filter((p) => p.id !== id),
          ...(preferences.favouriteProductId === id ? { preferences: { ...preferences, favouriteProductId: null } } : null),
          entries: entries.map((e) => (e.productId === id ? { ...e, productId: null } : e)),
        });
      },
      rateDrink(productId: string, stars: number | null) {
        const others = latest.current.ratings.filter((r) => r.id !== productId);
        commit({ ratings: stars === null ? others : [...others, { id: productId, stars }] });
      },
      relabelPrices(from: Currency, to: Currency) {
        setEntries(latest.current.entries.map((e) => (e.price !== null && e.currency === from ? { ...e, currency: to } : e)));
      },
      updatePreferences(patch: Partial<Preferences>) {
        const { preferences } = latest.current;
        const keys = Object.keys(patch) as (keyof Preferences)[];
        if (keys.some((k) => patch[k] !== preferences[k])) commit({ preferences: { ...preferences, ...patch } });
      },

      loadSampleData() {
        const now = new Date();
        const real = latest.current.entries.filter((e) => !e.isSample);
        setEntries([...real, ...createSampleEntries(latest.current.catalogue, toDateKey(now), toTimeKey(now))]);
      },
      clearSampleData: () => setEntries(latest.current.entries.filter((e) => !e.isSample)),
      deleteAllData: () => commit({ entries: [], customProducts: [], ratings: [], preferences: DEFAULT_PREFERENCES }),
    };
  }, [commit]);

  const priced = useMemo(() => inCurrency(data.entries, data.preferences.currency), [data.entries, data.preferences.currency]);

  const value = useMemo<AppData>(
    () => ({
      status,
      retry,
      ...data,
      priced,
      sync: {
        ...progress,
        waiting: Object.keys(data.sync.pending).length,
        restoring: accountId !== null && progress.phase === 'syncing' && data.sync.entryRev === 0 && data.entries.length === 0,
      },
      syncNow,
      leaveAccount,
      deleteAccount,
      products: [...data.customProducts, ...data.catalogue],
      hasSampleData: data.entries.some((e) => e.isSample),
      ...actions,
    }),
    [status, retry, data, priced, actions, progress, accountId, syncNow, leaveAccount, deleteAccount],
  );

  return <Context value={value}>{children}</Context>;
}

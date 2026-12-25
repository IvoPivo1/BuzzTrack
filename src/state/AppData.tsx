import {
  createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren,
} from 'react';

import { repository } from '@/data';
import { createSampleEntries } from '@/data/sampleEntries';
import { toDateKey, toInstant, toTimeKey } from '@/domain/dates';
import { snapshotOf } from '@/domain/products';
import { DEFAULT_PREFERENCES, type DrinkEntry, type Preferences, type Product } from '@/domain/types';

import { changedYears, createEntry, sortEntries, type DrinkDraft } from './entryActions';
import { useToast } from './Toast';

type Status = 'loading' | 'ready' | 'error';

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
  preferences: Preferences;
  hasSampleData: boolean;
  logDrink: (product: Product, draft: DrinkDraft) => DrinkEntry;
  updateEntry: (id: string, draft: DrinkDraft, product?: Product) => void;
  deleteEntry: (id: string) => void;
  restoreEntry: (entry: DrinkEntry) => void;
  saveCustomProduct: (product: Product) => void;
  deleteCustomProduct: (id: string) => void;
  updatePreferences: (patch: Partial<Preferences>) => void;
  loadSampleData: () => void;
  clearSampleData: () => void;
  deleteAllData: () => void;
}

const Context = createContext<AppData | null>(null);

export function useAppData(): AppData {
  const value = use(Context);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider');
  return value;
}

interface Snapshot {
  catalogue: Product[];
  customProducts: Product[];
  entries: DrinkEntry[];
  preferences: Preferences;
}

const EMPTY: Snapshot = { catalogue: [], customProducts: [], entries: [], preferences: DEFAULT_PREFERENCES };

async function loadSnapshot(): Promise<Snapshot> {
  const [catalogue, customProducts, stored, preferences, firstRun] = await Promise.all([
    repository.loadCatalogue(),
    repository.loadCustomProducts(),
    repository.loadEntries(),
    repository.loadPreferences(),
    repository.isFirstRun(),
  ]);
  let entries = stored;
  if (firstRun && stored.length === 0) {
    const now = new Date();
    entries = createSampleEntries(catalogue, toDateKey(now), toTimeKey(now));
    await repository.saveEntries(entries, changedYears([], entries));
    await repository.markStarted();
  }
  return { catalogue, customProducts, preferences, entries: sortEntries(entries) };
}

export function AppDataProvider({ children }: PropsWithChildren) {
  const { showToast } = useToast();
  const [status, setStatus] = useState<Status>('loading');
  const [data, setData] = useState<Snapshot>(EMPTY);
  const [attempt, setAttempt] = useState(0);
  /** Latest data, so two quick taps never build on a stale copy. */
  const latest = useRef<Snapshot>(EMPTY);
  /** Writes run one after another, in the order the user made them. */
  const queue = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let cancelled = false;
    loadSnapshot().then(
      (loaded) => {
        if (cancelled) return;
        latest.current = loaded;
        setData(loaded);
        setStatus('ready');
      },
      () => !cancelled && setStatus('error'),
    );
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  /** Shows the change at once and saves it in the background. */
  const commit = useCallback(
    (patch: Partial<Snapshot>) => {
      const before = latest.current;
      const after = { ...before, ...patch };
      latest.current = after;
      setData(after);
      queue.current = queue.current
        .then(async () => {
          if (patch.entries) await repository.saveEntries(after.entries, changedYears(before.entries, after.entries));
          if (patch.customProducts) await repository.saveCustomProducts(after.customProducts);
          if (patch.preferences) await repository.savePreferences(after.preferences);
        })
        .catch(() => {
          showToast({ text: "That change couldn't be saved on this phone. Check its free storage, then try again." });
        });
    },
    [showToast],
  );

  const actions = useMemo(() => {
    const setEntries = (entries: DrinkEntry[]) => commit({ entries: sortEntries(entries) });
    return {
      logDrink(product: Product, draft: DrinkDraft) {
        const entry = createEntry(product, draft);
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
        const { customProducts, entries } = latest.current;
        commit({
          customProducts: customProducts.filter((p) => p.id !== id),
          entries: entries.map((e) => (e.productId === id ? { ...e, productId: null } : e)),
        });
      },
      updatePreferences: (patch: Partial<Preferences>) =>
        commit({ preferences: { ...latest.current.preferences, ...patch } }),

      loadSampleData() {
        const now = new Date();
        const real = latest.current.entries.filter((e) => !e.isSample);
        setEntries([...real, ...createSampleEntries(latest.current.catalogue, toDateKey(now), toTimeKey(now))]);
      },
      clearSampleData: () => setEntries(latest.current.entries.filter((e) => !e.isSample)),
      deleteAllData: () => commit({ entries: [], customProducts: [], preferences: DEFAULT_PREFERENCES }),
    };
  }, [commit]);

  const value = useMemo<AppData>(
    () => ({
      status,
      retry,
      ...data,
      products: [...data.customProducts, ...data.catalogue],
      hasSampleData: data.entries.some((e) => e.isSample),
      ...actions,
    }),
    [status, retry, data, actions],
  );

  return <Context value={value}>{children}</Context>;
}

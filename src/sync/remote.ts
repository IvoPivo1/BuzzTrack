import type { DrinkEntry, Preferences, Product, Rating } from '@/domain/types';

export interface RemoteRecord<T> {
  id: string;
  /** When it was last changed, UTC. */
  at: string;
  /** null when it was deleted. */
  value: T | null;
}

export interface RemotePage<T> {
  records: readonly RemoteRecord<T>[];
  /** Number of the last change in this page. */
  rev: number;
  more: boolean;
}

/** What syncing needs from the account. `cloud/supabaseRemote.ts` is the real one. */
export interface SyncRemote {
  pushEntries(records: readonly RemoteRecord<DrinkEntry>[]): Promise<void>;
  pushProducts(records: readonly RemoteRecord<Product>[]): Promise<void>;
  pushRatings(records: readonly RemoteRecord<Rating>[]): Promise<void>;
  pushPreferences(at: string, value: Preferences): Promise<void>;
  pullEntries(afterRev: number, limit: number): Promise<RemotePage<DrinkEntry>>;
  pullProducts(afterRev: number, limit: number): Promise<RemotePage<Product>>;
  pullRatings(afterRev: number, limit: number): Promise<RemotePage<Rating>>;
  pullPreferences(): Promise<{ at: string; value: Preferences }>;
}

/**
 * offline: no connection, try later. rejected: the content of a record was refused.
 * signed-out: the account no longer accepts this phone. failed: anything else.
 */
export type SyncErrorKind = 'offline' | 'rejected' | 'signed-out' | 'failed';

export class SyncError extends Error {
  constructor(
    readonly kind: SyncErrorKind,
    detail = '',
  ) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'SyncError';
  }
}

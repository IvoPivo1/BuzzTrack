import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';

import type { ScanResult } from '@/domain/scan';

import { supabase } from './client';

export type ScanProblem = 'offline' | 'signed_out' | 'daily_limit' | 'busy' | 'not_set_up' | 'failed';

const PROBLEMS: readonly string[] = ['signed_out', 'daily_limit', 'busy', 'not_set_up'] satisfies ScanProblem[];
/** A little longer than the server waits for the AI. */
const TIMEOUT_MS = 40_000;

export type ScanAnswer = { ok: true; scan: ScanResult } | { ok: false; problem: ScanProblem };

/** Sends a photo to the `scan-drink` function. The photo isn't stored there. */
export async function scanDrink(imageBase64: string, signal: AbortSignal): Promise<ScanAnswer> {
  if (!supabase) return { ok: false, problem: 'not_set_up' };
  const { data, error } = await supabase.functions.invoke<ScanResult>('scan-drink', {
    body: { image: imageBase64 }, signal, timeout: TIMEOUT_MS,
  });
  if (data && !error) return { ok: true, scan: data };
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    if (body?.error && PROBLEMS.includes(body.error)) return { ok: false, problem: body.error as ScanProblem };
    // Supabase itself turns away an expired session, before the function runs.
    return { ok: false, problem: response.status === 401 ? 'signed_out' : 'failed' };
  }
  return { ok: false, problem: error instanceof FunctionsFetchError ? 'offline' : 'failed' };
}

/**
 * Notes which product the user logged after a scan, next to what the AI saw. It only tells
 * us how often the AI is right, so a failure is not worth interrupting anyone for.
 */
export function confirmScan(scanId: string, productId: string): void {
  supabase?.from('drink_scans').update({ confirmed_product_id: productId }).eq('id', scanId).then(undefined, () => undefined);
}

/** Forgets what the scanner saw. Returns false when that failed. */
export async function deleteScans(userId: string): Promise<boolean> {
  if (!supabase) return true;
  const { error } = await supabase.from('drink_scans').delete().eq('user_id', userId);
  return !error;
}

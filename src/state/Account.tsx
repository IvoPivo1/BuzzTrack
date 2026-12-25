import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';

import { supabase } from '@/cloud/client';
import { readJson, writeJson } from '@/data/storage';

import { useToast } from './Toast';

export interface Account {
  id: string;
  email: string;
}

interface AccountApi {
  /** False when no Supabase project is configured. The app then hides everything about accounts. */
  available: boolean;
  /** True once we know whether someone is signed in. Never waits for the network. */
  ready: boolean;
  account: Account | null;
  /** Signs out on this phone only. Works without a connection. */
  signOut: () => Promise<void>;
}

const Context = createContext<AccountApi | null>(null);
const KEY = 'buzztrack/account';

export function useAccount(): AccountApi {
  const value = use(Context);
  if (!value) throw new Error('useAccount must be used inside AccountProvider');
  return value;
}

export function AccountProvider({ children }: PropsWithChildren) {
  const [account, setAccount] = useState<Account | null>(null);
  const [ready, setReady] = useState(supabase === null);
  const { showToast } = useToast();
  const latest = useRef<Account | null>(null);
  const leaving = useRef(false);

  const change = useCallback((next: Account | null) => {
    if (latest.current?.id === next?.id && latest.current?.email === next?.email) return;
    latest.current = next;
    setAccount(next);
    writeJson(KEY, next).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    let subscription: { unsubscribe: () => void } | undefined;
    readJson<Account | null>(KEY, null)
      .catch(() => null)
      .then((stored) => {
        if (cancelled || !supabase) return;
        latest.current = stored;
        setAccount(stored);
        setReady(true);
        subscription = supabase.auth.onAuthStateChange((event, session) => {
          // Without a connection there may be no session to show, although the person is still
          // signed in. Only an explicit SIGNED_OUT ends it.
          if (session) change({ id: session.user.id, email: session.user.email ?? '' });
          else if (event === 'SIGNED_OUT' && latest.current) {
            if (!leaving.current) {
              showToast({ text: 'You were signed out', detail: 'Sign in again to see your drinks and keep them in sync' });
            }
            change(null);
          }
        }).data.subscription;
      });
    return () => {
      cancelled = true;
      subscription?.unsubscribe();
    };
  }, [change, showToast]);

  // Phones pause timers in the background, so the session is renewed only while the app is open.
  useEffect(() => {
    if (!supabase || Platform.OS === 'web') return;
    const { auth } = supabase;
    const update = (state: string | null | undefined) => void (state === 'active' ? auth.startAutoRefresh() : auth.stopAutoRefresh());
    update(AppState.currentState);
    const subscription = AppState.addEventListener('change', update);
    return () => subscription.remove();
  }, []);

  const signOut = useCallback(async () => {
    leaving.current = true;
    await supabase?.auth.signOut({ scope: 'local' }).catch(() => undefined);
    // Also when the session was already gone and the client had nothing to announce.
    change(null);
    leaving.current = false;
  }, [change]);

  const value = useMemo(() => ({ available: supabase !== null, ready, account, signOut }), [ready, account, signOut]);
  return <Context value={value}>{children}</Context>;
}

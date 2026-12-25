import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { FriendsError } from '@/cloud/friends';

export interface Online<T> {
  /** The last answer. Stays while a newer one is fetched, and when that fails. */
  data: T | null;
  problem: FriendsError['kind'] | null;
  reload: () => Promise<void>;
}

/** Something that only the server knows, fetched each time the screen comes into view. `load` must be stable. */
export function useOnline<T>(load: () => Promise<T>): Online<T> {
  const [data, setData] = useState<T | null>(null);
  const [problem, setProblem] = useState<FriendsError['kind'] | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const answer = await load();
      // An answer that was overtaken by a newer request is out of date.
      if (mine !== latest.current) return;
      setData(answer);
      setProblem(null);
    } catch (error) {
      if (mine === latest.current) setProblem(error instanceof FriendsError ? error.kind : 'failed');
    }
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      return () => {
        latest.current++;
      };
    }, [reload]),
  );
  return { data, problem, reload };
}

export const PROBLEM_TEXT: Record<FriendsError['kind'], { title: string; message: string }> = {
  offline: { title: 'No connection', message: 'Friends need the internet. Check your connection, then try again.' },
  failed: { title: "Friends couldn't be opened", message: 'Something went wrong. Try again in a moment.' },
};

import { createContext, use, useCallback, useMemo, useState, type PropsWithChildren } from 'react';

import type { Discovery } from '@/domain/discovery';

interface DiscoveryApi {
  /** The find being celebrated right now. */
  discovery: Discovery | null;
  celebrate: (discovery: Discovery) => void;
  finish: () => void;
}

const Context = createContext<DiscoveryApi | null>(null);

export function useDiscovery(): DiscoveryApi {
  const value = use(Context);
  if (!value) throw new Error('useDiscovery must be used inside DiscoveryProvider');
  return value;
}

export function DiscoveryProvider({ children }: PropsWithChildren) {
  const [discovery, setDiscovery] = useState<Discovery | null>(null);
  const finish = useCallback(() => setDiscovery(null), []);
  const value = useMemo(() => ({ discovery, celebrate: setDiscovery, finish }), [discovery, finish]);
  return <Context value={value}>{children}</Context>;
}

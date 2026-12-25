import { useDiscovery } from '@/state/Discovery';

import { DiscoveryScreen } from './DiscoveryScreen';

/** Shows the celebration on top of every screen while there is one. */
export function DiscoveryHost() {
  const { discovery } = useDiscovery();
  return discovery ? <DiscoveryScreen key={discovery.entryId} discovery={discovery} /> : null;
}

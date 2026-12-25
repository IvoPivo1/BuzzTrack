import { discoveryOf } from '@/domain/discovery';
import { formatMg } from '@/domain/format';
import type { Product } from '@/domain/types';
import { useAppData } from '@/state/AppData';
import { defaultDraft, type DrinkDraft } from '@/state/entryActions';
import { useDiscovery } from '@/state/Discovery';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';

/** Logs a drink. A new one for the collection is celebrated, any other gets a message. Both can undo it. */
export function useLogDrink() {
  const { entries, catalogue, logDrink, deleteEntry } = useAppData();
  const { showToast, hideToast } = useToast();
  const { celebrate } = useDiscovery();

  return (product: Product, draft: DrinkDraft = defaultDraft(product)) => {
    const entry = logDrink(product, draft);
    const discovery = discoveryOf(entry, entries, catalogue);
    if (discovery) {
      hideToast();
      celebrate(discovery);
      return;
    }
    haptics.success();
    const caffeine = draft.caffeineMg === null ? 'Caffeine not recorded' : formatMg(draft.caffeineMg);
    showToast({
      text: `Logged ${product.name}`,
      detail: caffeine,
      action: { label: 'Undo', onPress: () => deleteEntry(entry.id) },
    });
  };
}

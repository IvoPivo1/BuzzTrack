import { discoveryOf } from '@/domain/discovery';
import { formatMg } from '@/domain/format';
import { mayDisturbSleep } from '@/domain/sleep';
import type { Product } from '@/domain/types';
import { useAppData } from '@/state/AppData';
import { defaultDraft, type DrinkDraft } from '@/state/entryActions';
import { useDiscovery } from '@/state/Discovery';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';

/** Logs a drink. A new one for the collection is celebrated, any other gets a message. Both can undo it. */
export function useLogDrink() {
  const { entries, catalogue, preferences, logDrink, deleteEntry } = useAppData();
  const { showToast, hideToast } = useToast();
  const { celebrate } = useDiscovery();

  return (product: Product, checked?: DrinkDraft) => {
    const draft = checked ?? defaultDraft(product, preferences.currency, entries);
    const entry = logDrink(product, draft);
    const discovery = discoveryOf(entry, entries, catalogue);
    if (discovery) {
      hideToast();
      celebrate(discovery);
      return;
    }
    haptics.success();
    const caffeine = draft.caffeineMg === null ? 'Caffeine not recorded' : formatMg(draft.caffeineMg);
    // The form has already said it. One tap skips the form.
    const late = !checked && mayDisturbSleep(draft, entries, preferences.bedtime);
    showToast({
      text: `Logged ${product.name}`,
      detail: late ? `${caffeine}. This one may keep you awake tonight.` : caffeine,
      action: { label: 'Undo', onPress: () => deleteEntry(entry.id) },
    });
  };
}

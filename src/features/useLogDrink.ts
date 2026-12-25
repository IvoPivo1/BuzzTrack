import { formatMg } from '@/domain/format';
import type { Product } from '@/domain/types';
import { useAppData } from '@/state/AppData';
import { defaultDraft, type DrinkDraft } from '@/state/entryActions';
import { useToast } from '@/state/Toast';
import { haptics } from '@/theme/haptics';

/** Logs a drink and confirms it with a message that can undo it. */
export function useLogDrink() {
  const { entries, logDrink, deleteEntry } = useAppData();
  const { showToast } = useToast();

  return (product: Product, draft: DrinkDraft = defaultDraft(product)) => {
    const isNew = !entries.some((e) => e.productId === product.id);
    const entry = logDrink(product, draft);
    haptics.success();
    const caffeine = draft.caffeineMg === null ? 'Caffeine not recorded' : formatMg(draft.caffeineMg);
    showToast({
      text: `Logged ${product.name}`,
      detail: isNew ? `${caffeine}. New in your collection` : caffeine,
      action: { label: 'Undo', onPress: () => deleteEntry(entry.id) },
    });
  };
}

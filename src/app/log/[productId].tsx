import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Sheet } from '@/components/ui/Sheet';
import { DrinkFields } from '@/components/forms/DrinkFields';
import { useDrinkForm } from '@/components/forms/useDrinkForm';
import type { Product } from '@/domain/types';
import { DrinkBanner } from '@/features/DrinkBanner';
import { useLogDrink } from '@/features/useLogDrink';
import { closeSheets } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { defaultDraft } from '@/state/entryActions';
import { useToday } from '@/state/useToday';

export default function ConfirmDrink() {
  const { productId } = useLocalSearchParams<{ productId: string }>();
  const { products } = useAppData();
  const product = products.find((p) => p.id === productId);
  if (!product) {
    return (
      <Sheet title="Log a drink">
        <EmptyState
          title="That drink is gone"
          message="It may have been deleted. Pick another one from the list."
          action={{ label: 'Choose a drink', onPress: () => router.replace('/log') }}
        />
      </Sheet>
    );
  }
  return <ConfirmForm product={product} />;
}

function ConfirmForm({ product }: { product: Product }) {
  const today = useToday();
  const log = useLogDrink();
  const [initial] = useState(() => defaultDraft(product));
  const form = useDrinkForm(initial, product);

  const save = () => {
    const draft = form.submit(today);
    if (!draft) return;
    log(product, draft);
    closeSheets();
  };

  return (
    <Sheet title="Log a drink" footer={<Button label="Log drink" onPress={save} />}>
      <DrinkBanner product={product} />
      <DrinkFields form={form} today={today} />
    </Sheet>
  );
}

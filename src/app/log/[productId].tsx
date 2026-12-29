import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Section } from '@/components/ui/Section';
import { Sheet } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { ProductRow } from '@/components/drinks/ProductRow';
import { DrinkFields } from '@/components/forms/DrinkFields';
import { useDrinkForm } from '@/components/forms/useDrinkForm';
import { parseTime } from '@/domain/dates';
import { parseAmount } from '@/domain/format';
import { mayDisturbSleep } from '@/domain/sleep';
import { scaleCaffeine } from '@/domain/products';
import type { Product } from '@/domain/types';
import { SleepNote } from '@/features/SleepNote';
import { DrinkBanner } from '@/features/DrinkBanner';
import { useLogDrink } from '@/features/useLogDrink';
import { confirmScan } from '@/cloud/scanner';
import { closeSheets } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { defaultDraft } from '@/state/entryActions';
import { useToday } from '@/state/useToday';
import { space } from '@/theme/tokens';

type Params = {
  productId: string;
  /** Set when the drink came from the camera. The rest only matters then. */
  scan?: string;
  /** Size read from the can, in ml. */
  volume?: string;
  /** Ids of other products it could be, separated by commas. */
  others?: string;
  /** '1' when the AI had no doubt. */
  sure?: string;
};

/** Check and save a drink. After a scan, also the place to correct what the camera saw. */
export default function ConfirmDrink() {
  const { productId } = useLocalSearchParams<Params>();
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
  // Another product brings its own size and caffeine, so the form starts over.
  return <ConfirmForm key={product.id} product={product} />;
}

function ConfirmForm({ product }: { product: Product }) {
  const today = useToday();
  const log = useLogDrink();
  const { scan, volume, others, sure } = useLocalSearchParams<Params>();
  const { products, entries, preferences } = useAppData();
  const [initial] = useState(() => {
    const draft = defaultDraft(product, preferences.currency, entries);
    const read = Number(volume);
    // Same strength in another can size. The AI never supplies caffeine.
    return read > 0 ? { ...draft, volumeMl: read, caffeineMg: scaleCaffeine(product, read) } : draft;
  });
  const form = useDrinkForm(initial, product);

  const { date, time, caffeine } = form.values;
  const localTime = parseTime(time);
  const late =
    date === today && localTime !== null &&
    mayDisturbSleep({ localDate: date, localTime, caffeineMg: parseAmount(caffeine) ?? null }, entries, preferences.bedtime);

  const save = () => {
    const draft = form.submit(today);
    if (!draft) return;
    log(product, draft);
    if (scan) confirmScan(scan, product.id);
    closeSheets();
  };

  const alternatives = (others?.split(',') ?? []).flatMap((id) => products.find((p) => p.id === id) ?? []);
  const swap = (next: Product) =>
    router.setParams({
      productId: next.id,
      others: [product, ...alternatives.filter((p) => p !== next)].map((p) => p.id).join(','),
      // The user has chosen, so there is no doubt left.
      sure: '1',
    });

  return (
    <Sheet title={scan ? 'Is this your drink?' : 'Log a drink'} footer={<Button label="Log drink" onPress={save} />}>
      <View style={{ gap: space.md }}>
        <DrinkBanner product={product} />
        {scan ? (
          <>
            {sure === '1' ? null : <Text>This is a best guess. Compare the name with your can before you log it.</Text>}
            <Button
              label="Pick another drink"
              kind="secondary"
              icon="swap-horizontal"
              onPress={() => router.push({ pathname: '/log', params: { scan } })}
            />
          </>
        ) : null}
      </View>
      {alternatives.length > 0 ? (
        <Section title="It could also be">
          <View style={{ gap: space.sm }}>
            {alternatives.map((p) => (
              <ProductRow key={p.id} product={p} onPress={swap} />
            ))}
          </View>
        </Section>
      ) : null}
      {late && preferences.bedtime ? <SleepNote bedtime={preferences.bedtime} /> : null}
      <DrinkFields form={form} today={today} currency={preferences.currency} />
    </Sheet>
  );
}

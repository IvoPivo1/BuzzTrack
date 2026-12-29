import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { priceText, validateDrink } from '@/components/forms/useDrinkForm';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Field } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { Tappable } from '@/components/ui/Tappable';
import { Text } from '@/components/ui/Text';
import { codeFor } from '@/domain/products';
import type { CanArt, Product } from '@/domain/types';
import { DrinkBanner } from '@/features/DrinkBanner';
import { goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { newId } from '@/state/entryActions';
import { useToast } from '@/state/Toast';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

const COLOURS: readonly (CanArt & { label: string })[] = [
  { label: 'Purple', base: '#8B5CF6', accent: '#C6F36A', pattern: 'slashes' },
  { label: 'Blue', base: '#42C8FF', accent: '#1F4FA8', pattern: 'waves' },
  { label: 'Orange', base: '#FFAA55', accent: '#B8387A', pattern: 'rings' },
  { label: 'Green', base: '#6CC25B', accent: '#F6E27A', pattern: 'dots' },
  { label: 'Red', base: '#D9434F', accent: '#FFC9A3', pattern: 'peaks' },
  { label: 'Black', base: '#22222E', accent: '#C6F36A', pattern: 'burst' },
];

const text = (n: number | null | undefined) => (n == null ? '' : String(n));

/** Create or edit a drink that is missing from the catalogue. */
export default function MyDrink() {
  const params = useLocalSearchParams<{
    id?: string; log?: string;
    /** What is already known about a new drink, from a search or a scan. */
    brand?: string; name?: string; flavour?: string; volume?: string;
    scan?: string;
  }>();
  const theme = useTheme();
  const { customProducts, preferences, saveCustomProduct, deleteCustomProduct } = useAppData();
  const { showToast } = useToast();
  const existing = customProducts.find((p) => p.id === params.id);

  const [brand, setBrand] = useState(existing?.brand ?? params.brand?.slice(0, 40) ?? '');
  const [name, setName] = useState(existing?.name ?? params.name?.slice(0, 50) ?? '');
  const [flavour, setFlavour] = useState(existing?.flavour ?? params.flavour?.slice(0, 50) ?? '');
  const [volume, setVolume] = useState(existing ? text(existing.volumeMl) : params.volume || '500');
  const [caffeine, setCaffeine] = useState(text(existing?.caffeineMg));
  const [price, setPrice] = useState(priceText(existing?.defaultPriceSek ?? null));
  const [art, setArt] = useState<CanArt>(existing?.art ?? COLOURS[0]);
  const [errors, setErrors] = useState<{ brand?: string; name?: string; volume?: string; caffeine?: string; price?: string }>({});
  const [asking, setAsking] = useState(false);

  const preview = {
    brand: brand.trim() || 'Brand', name: name.trim() || 'Your drink', flavour: flavour.trim(), code: codeFor(name), art, imageUrl: null,
  };

  const save = () => {
    // Time and date don't apply to a product, so fixed valid values are passed.
    const { errors: found, draft } = validateDrink({ volume, caffeine, price, time: '00:00', date: '' }, 'today', '');
    const next = {
      ...found,
      ...(brand.trim() ? null : { brand: 'Enter the brand on the can' }),
      ...(name.trim() ? null : { name: 'Enter the name or flavour' }),
    };
    setErrors(next);
    if (!draft || next.brand || next.name) return;
    const product: Product = {
      ...preview,
      art: { base: art.base, accent: art.accent, pattern: art.pattern },
      id: existing?.id ?? `custom-${newId()}`,
      volumeMl: draft.volumeMl,
      caffeineMg: draft.caffeineMg,
      defaultPriceSek: draft.price,
      category: 'energy',
      active: true,
      isCustom: true,
      caffeineChecked: false,
    };
    saveCustomProduct(product);
    if (params.log === '1') {
      router.replace({ pathname: '/log/[productId]', params: { productId: product.id, scan: params.scan, sure: '1' } });
    } else {
      showToast({ text: `Saved ${product.name}` });
      goBack();
    }
  };

  return (
    <Sheet title={existing ? 'Edit your drink' : 'Add a drink'} footer={<Button label={params.log === '1' ? 'Save and continue' : 'Save drink'} onPress={save} />}>
      <DrinkBanner product={preview} />
      <View style={{ gap: space.lg }}>
        <Field label="Brand" value={brand} onChangeText={setBrand} error={errors.brand} maxLength={40} autoCapitalize="words" />
        <Field label="Name" value={name} onChangeText={setName} error={errors.name} maxLength={50} autoCapitalize="words" />
        <Field label="Flavour" placeholder="Optional" value={flavour} onChangeText={setFlavour} maxLength={50} />
        <View style={styles.pair}>
          <View style={styles.half}>
            <Field label="Volume" unit="ml" keyboardType="decimal-pad" value={volume} onChangeText={setVolume} error={errors.volume} />
          </View>
          <View style={styles.half}>
            <Field label="Caffeine" unit="mg" keyboardType="decimal-pad" value={caffeine} onChangeText={setCaffeine} error={errors.caffeine} hint={params.scan ? "Per can. The scanner doesn't read this" : 'Per can'} />
          </View>
        </View>
        {preferences.currency === 'SEK' ? (
          // The product only holds kronor. In another currency the app remembers what was paid last time.
          <Field label="Usual price" unit="kr" placeholder="Optional" keyboardType="decimal-pad" value={price} onChangeText={setPrice} error={errors.price} />
        ) : null}
        <View style={{ gap: space.sm }}>
          <Text variant="label">Can colour</Text>
          <View style={styles.colours}>
            {COLOURS.map((c) => {
              const selected = c.base === art.base;
              return (
                <Tappable
                  key={c.label}
                  accessibilityLabel={c.label}
                  accessibilityState={{ selected }}
                  onPress={() => setArt(c)}
                  style={[styles.ring, { borderColor: selected ? theme.text : 'transparent' }]}>
                  <View style={[styles.swatch, { backgroundColor: c.base, borderColor: c.accent }]} />
                </Tappable>
              );
            })}
          </View>
        </View>
      </View>
      {existing ? <Button label="Delete drink" kind="danger" icon="trash-outline" onPress={() => setAsking(true)} /> : null}
      <ConfirmDialog
        visible={asking}
        title={`Delete ${existing?.name ?? ''}?`}
        message="It leaves your list of drinks. Everything you already logged stays in your history."
        confirmLabel="Delete drink"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          goBack();
          if (existing) deleteCustomProduct(existing.id);
        }}
      />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, minWidth: 0 },
  colours: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  ring: { width: 48, height: 48, borderRadius: 24, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 36, height: 36, borderRadius: 18, borderWidth: 6 },
});

import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { confirmScan } from '@/cloud/scanner';
import { ProductRow } from '@/components/drinks/ProductRow';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { ChipRow } from '@/components/ui/ChipRow';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Sheet } from '@/components/ui/Sheet';
import { searchProducts } from '@/domain/products';
import type { Product } from '@/domain/types';
import { useLogDrink } from '@/features/useLogDrink';
import { closeSheets, goBack } from '@/navigation';
import { useAppData } from '@/state/AppData';
import { gutter, space } from '@/theme/tokens';

/**
 * Pick a drink to log. With `replace`, picks the product for an existing entry instead.
 * With `scan`, corrects what the camera saw. With `favourite`, picks the drink on the profile.
 */
export default function LogDrink() {
  const { replace, scan, favourite, query: start } = useLocalSearchParams<{ replace?: string; scan?: string; favourite?: string; query?: string }>();
  const { products, entries, updateEntry, updatePreferences } = useAppData();
  const insets = useSafeAreaInsets();
  const log = useLogDrink();
  const [query, setQuery] = useState(start ?? '');
  const [brand, setBrand] = useState<string | null>(null);
  const search = useDeferredValue(query);

  const brands = useMemo(() => [...new Set(products.map((p) => p.brand))], [products]);
  /** Most recently drunk first, then catalogue order. */
  const ordered = useMemo(() => {
    const lastUse = new Map<string, number>();
    entries.forEach((e, i) => {
      if (e.productId !== null && !lastUse.has(e.productId)) lastUse.set(e.productId, i);
    });
    const place = (p: Product) => lastUse.get(p.id) ?? Infinity;
    return products
      .map((p, i) => ({ p, i }))
      .sort((a, b) => (place(a.p) === place(b.p) ? a.i - b.i : place(a.p) - place(b.p)))
      .map(({ p }) => p);
  }, [products, entries]);
  const results = useMemo(() => searchProducts(ordered, search, brand), [ordered, search, brand]);

  const addOwn = () => router.push({ pathname: '/my-drink', params: { name: query.trim(), log: replace ? '' : '1', scan } });

  const choose = (product: Product) => {
    if (favourite) {
      updatePreferences({ favouriteProductId: product.id });
      goBack();
      return;
    }
    const entry = replace ? entries.find((e) => e.id === replace) : undefined;
    if (!entry) {
      router.push({ pathname: '/log/[productId]', params: { productId: product.id, scan, sure: '1' } });
      return;
    }
    const { localDate, localTime, price, note } = entry;
    updateEntry(entry.id, { localDate, localTime, price, note, volumeMl: product.volumeMl, caffeineMg: product.caffeineMg }, product);
    goBack();
  };

  return (
    <Sheet title={favourite ? 'Your favourite' : replace ? 'Change drink' : 'Log a drink'} scroll={false}>
      <View style={{ paddingHorizontal: gutter, gap: space.md, paddingBottom: space.md }}>
        <Field
          label="Search"
          placeholder="Brand, name or flavour"
          value={query}
          onChangeText={setQuery}
          autoCorrect={false}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        <ChipRow>
          <Chip label="All brands" selected={brand === null} onPress={() => setBrand(null)} />
          {brands.map((b) => (
            <Chip key={b} label={b} selected={brand === b} onPress={() => setBrand(brand === b ? null : b)} />
          ))}
        </ChipRow>
      </View>
      <FlatList
        data={results}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            onPress={choose}
            onQuickLog={
              replace || favourite
                ? undefined
                : (p) => {
                    log(p);
                    if (scan) confirmScan(scan, p.id);
                    closeSheets();
                  }
            }
          />
        )}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={9}
        contentContainerStyle={{ gap: space.sm, paddingHorizontal: gutter, paddingBottom: insets.bottom + space.xl }}
        ListEmptyComponent={
          <EmptyState
            title="No match"
            message={query.trim() ? `"${query.trim()}" isn't in the catalogue yet. Add it once and it stays in your list, or ask us to add it for everyone.` : 'Try another brand.'}
          />
        }
        ListFooterComponent={
          favourite ? undefined : (
            <View style={{ gap: space.sm, marginTop: space.sm }}>
              <Button label="Add it to my own drinks" kind={results.length ? 'secondary' : 'primary'} icon="create-outline" onPress={addOwn} />
              <Button
                label="My drink is missing" kind="secondary" icon="chatbubble-outline"
                onPress={() => router.push({ pathname: '/missing-drink', params: { name: query.trim() } })}
              />
            </View>
          )
        }
      />
    </Sheet>
  );
}

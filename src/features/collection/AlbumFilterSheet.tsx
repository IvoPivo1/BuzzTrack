import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import { FilterFrame } from '@/components/ui/FilterFrame';
import { Section } from '@/components/ui/Section';
import { formatVolume, plural } from '@/domain/format';
import { FLAVOUR_FAMILIES, flavourFamilies } from '@/domain/products';
import type { ProductCategory } from '@/domain/types';
import { space } from '@/theme/tokens';

import { caffeineBand, NO_ALBUM_FILTER, type AlbumFilter, type AlbumItem, type CaffeineBand } from './album';

const TYPES: Record<ProductCategory, string> = { energy: 'Energy drink', performance: 'Performance', functional: 'Functional' };
const BANDS: Record<CaffeineBand, string> = { low: 'Under 100 mg', middle: '100 to 160 mg', high: 'Over 160 mg', unknown: 'Not listed' };

interface Option<T> {
  value: T;
  label: string;
}

interface Props {
  album: readonly AlbumItem[];
  value: AlbumFilter;
  /** How many drinks a filter would show, together with the search and the found or missing choice. */
  count: (filter: AlbumFilter) => number;
  onApply: (filter: AlbumFilter) => void;
  onClose: () => void;
}

/** Mounted only while open, so it always starts from the filter in use. */
export function AlbumFilterSheet({ album, value, count, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(value);
  // Only choices that exist in the album are offered.
  const options = useMemo(() => {
    const products = album.map((i) => i.product);
    const flavours = new Set(products.flatMap((p) => flavourFamilies(p.flavour)));
    const types = new Set(products.map((p) => p.category));
    const bands = new Set(products.map((p) => caffeineBand(p.caffeineMg)));
    const pick = <K extends string>(labels: Record<K, string>, present: Set<K>): Option<K>[] =>
      (Object.keys(labels) as K[]).filter((k) => present.has(k)).map((k) => ({ value: k, label: labels[k] }));
    return {
      brand: [...new Set(products.map((p) => p.brand))].map((b) => ({ value: b, label: b })),
      flavour: FLAVOUR_FAMILIES.filter((f) => flavours.has(f)).map((f) => ({ value: f, label: f })),
      category: pick(TYPES, types),
      caffeine: pick(BANDS, bands),
      volumeMl: [...new Set(products.map((p) => p.volumeMl).filter((v) => v > 0))]
        .sort((a, b) => a - b)
        .map((v) => ({ value: v, label: formatVolume(v) })),
    };
  }, [album]);

  const group = <K extends keyof AlbumFilter>(key: K, title: string, choices: readonly Option<NonNullable<AlbumFilter[K]>>[]) => (
    <Section title={title}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Chip label="All" selected={draft[key] === null} onPress={() => setDraft({ ...draft, [key]: null })} />
        {choices.map((c) => (
          <Chip key={c.label} label={c.label} selected={draft[key] === c.value} onPress={() => setDraft({ ...draft, [key]: c.value })} />
        ))}
      </View>
    </Section>
  );

  return (
    <FilterFrame
      title="Filter the album"
      applyLabel={`Show ${plural(count(draft), 'drink')}`}
      onApply={() => onApply(draft)}
      onReset={() => onApply(NO_ALBUM_FILTER)}
      onClose={onClose}>
      {group('brand', 'Brand', options.brand)}
      {group('flavour', 'Flavour', options.flavour)}
      {group('category', 'Type', options.category)}
      {group('caffeine', 'Caffeine per can', options.caffeine)}
      {group('volumeMl', 'Can size', options.volumeMl)}
    </FilterFrame>
  );
}

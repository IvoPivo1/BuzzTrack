import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { FlatList, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { signatureColour } from '@/components/drinks/canShape';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ScreenTitle, TAB_BAR_SPACE } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { Text } from '@/components/ui/Text';
import { completion, completionPercent, summariseCollection } from '@/domain/collection';
import { plural } from '@/domain/format';
import {
  activeAlbumFilters, albumItems, albumRows, EXTRAS, filterAlbum, NO_ALBUM_FILTER, type AlbumItem, type AlbumRow, type FoundFilter,
} from '@/features/collection/album';
import { AlbumCard } from '@/features/collection/AlbumCard';
import { AlbumFilterSheet } from '@/features/collection/AlbumFilterSheet';
import { Progress } from '@/features/collection/Progress';
import { SampleNotice } from '@/features/SampleNotice';
import { useAppData } from '@/state/AppData';
import { useToday } from '@/state/useToday';
import { brand, gutter, maxContentWidth, onBrand, radius, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type Tab = 'album' | 'progress';

const VIEWS = [{ value: 'album', label: 'Album' }, { value: 'progress', label: 'Progress' }] as const;
const SHOW = [{ value: 'all', label: 'All' }, { value: 'found', label: 'Found' }, { value: 'missing', label: 'Missing' }] as const;

const open = ({ key }: AlbumItem) => router.push({ pathname: '/collected/[key]', params: { key } });

export default function Collection() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { width } = useWindowDimensions();
  const { entries, catalogue, products } = useAppData();
  const { view: asked } = useLocalSearchParams<{ view?: Tab }>();
  const view: Tab = asked === 'progress' ? 'progress' : 'album';
  const [show, setShow] = useState<FoundFilter>('all');
  const [filter, setFilter] = useState(NO_ALBUM_FILTER);
  const [query, setQuery] = useState('');
  const [filtering, setFiltering] = useState(false);
  const search = useDeferredValue(query);

  const summary = useMemo(() => summariseCollection(entries, catalogue), [entries, catalogue]);
  const album = useMemo(() => albumItems(summary.items, products), [summary, products]);
  const columns = width >= 560 ? 4 : width >= 340 ? 3 : 2;
  const rows = useMemo(
    () => (view === 'album' ? albumRows(filterAlbum(album, filter, show, search), album, columns) : []),
    [view, album, filter, show, search, columns],
  );

  const { discovered, catalogueSize } = summary;
  const missing = catalogueSize - discovered;
  const filters = activeAlbumFilters(filter);
  const reset = () => {
    setFilter(NO_ALBUM_FILTER);
    setShow('all');
    setQuery('');
  };

  const renderRow = useCallback(
    ({ item: row }: { item: AlbumRow }) =>
      row.kind === 'page' ? (
        <PageTitle row={row} />
      ) : (
        <View style={styles.row}>
          {row.items.map((item) => (
            <AlbumCard key={item.key} item={item} onPress={open} />
          ))}
          {/* Keeps the cards of a short last row as wide as the others. */}
          {Array.from({ length: columns - row.items.length }, (_, i) => (
            <View key={i} style={styles.gap} />
          ))}
        </View>
      ),
    [columns],
  );

  return (
    <>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        renderItem={renderRow}
        style={{ backgroundColor: theme.background }}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + TAB_BAR_SPACE }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        initialNumToRender={6}
        windowSize={7}
        ListHeaderComponent={
          <View style={{ gap: space.xl }}>
            <ScreenTitle title="Collection" />
            {/* The first real drink replaces the samples here. */}
            {entries.every((e) => e.isSample) ? <SampleNotice /> : null}
            <View accessible style={styles.progress}>
              <View style={styles.figures}>
                <Text variant="figure" color={onBrand}>
                  {discovered} of {catalogueSize}
                </Text>
                <Text variant="heading" color={onBrand}>
                  {completionPercent(summary)}%
                </Text>
              </View>
              <Text variant="label" color={onBrand} style={{ marginBottom: space.md }}>
                {missing > 0 ? `${plural(missing, 'drink')} still to find` : 'You found every drink'}
              </Text>
              <ProgressBar value={completion(summary)} from={0} color={onBrand} track="rgba(21,21,31,0.2)" />
            </View>
            <Segmented label="Collection view" options={VIEWS} value={view} onChange={(v) => router.setParams({ view: v })} />
            {view === 'progress' ? (
              <Progress summary={summary} today={today} />
            ) : (
              <View style={{ gap: space.md }}>
                <View style={styles.search}>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Search the album"
                      placeholder="Brand, name or flavour"
                      value={query}
                      onChangeText={setQuery}
                      autoCorrect={false}
                      returnKeyType="search"
                      clearButtonMode="while-editing"
                    />
                  </View>
                  <IconButton
                    icon="options-outline"
                    label={filters > 0 ? `Filter, ${filters} active` : 'Filter'}
                    onPress={() => setFiltering(true)}
                    background={filters > 0 ? theme.text : undefined}
                    color={filters > 0 ? theme.background : undefined}
                    style={styles.filter}
                  />
                </View>
                <Segmented label="Show" options={SHOW} value={show} onChange={setShow} />
              </View>
            )}
          </View>
        }
        ListEmptyComponent={
          view === 'progress' ? undefined : show === 'found' && summary.items.length === 0 ? (
            <EmptyState
              title="Your album is waiting"
              message="Every new drink you log takes its place here."
              action={{ label: 'Log a drink', onPress: () => router.push('/log') }}
            />
          ) : show === 'missing' && missing === 0 ? (
            <EmptyState title="Nothing is missing" message="You found every drink in the catalogue. New ones appear here when they are added." />
          ) : (
            <EmptyState title="No match" message="No drink in the album fits this search and filter." action={{ label: 'Show all drinks', onPress: reset }} />
          )
        }
      />
      {filtering ? (
        <AlbumFilterSheet
          album={album}
          value={filter}
          count={(f) => filterAlbum(album, f, show, query).length}
          onClose={() => setFiltering(false)}
          onApply={(f) => {
            setFilter(f);
            setFiltering(false);
          }}
        />
      ) : null}
    </>
  );
}

/** Top of a brand's page, in the colour of its first can. */
function PageTitle({ row }: { row: Extract<AlbumRow, { kind: 'page' }> }) {
  const theme = useTheme();
  const { title, found, total, lead } = row;
  const extras = title === EXTRAS;
  return (
    <View style={styles.page}>
      <View style={styles.pageText}>
        <Text variant="heading" accessibilityRole="header" style={{ flexShrink: 1 }}>
          {title}
        </Text>
        <Text variant="label" tone="textMuted">
          {extras ? plural(total, 'drink') : found === total ? `All ${total} found` : `${found} of ${total}`}
        </Text>
      </View>
      {extras ? null : <ProgressBar value={found / total} color={signatureColour(lead.art)} track={theme.sunken} height={6} />}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: gutter, gap: space.sm, width: '100%', maxWidth: maxContentWidth + gutter * 2, alignSelf: 'center' },
  progress: { backgroundColor: brand.orange, borderRadius: radius.card, padding: space.xl },
  figures: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md },
  search: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm },
  filter: { width: 56, height: 56, borderRadius: radius.control },
  row: { flexDirection: 'row', gap: space.sm },
  gap: { flex: 1, padding: 6 },
  page: { gap: space.sm, paddingTop: space.xl, paddingBottom: space.xs },
  pageText: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: space.md },
});

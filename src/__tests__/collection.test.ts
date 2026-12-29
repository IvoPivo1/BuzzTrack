import { CATALOGUE } from '@/data/catalogue';
import { achievementProgress, ACHIEVEMENTS } from '@/domain/achievements';
import { favouriteOf, collectionStats, completionPercent, summariseCollection } from '@/domain/collection';
import { discoveryOf } from '@/domain/discovery';
import { flavourFamilies, snapshotOf } from '@/domain/products';
import type { DrinkEntry, Product } from '@/domain/types';
import { albumItems, albumRows, EXTRAS, filterAlbum, NO_ALBUM_FILTER } from '@/features/collection/album';

import { entry } from './fixtures';

const drink = (p: Product, day: string, patch: Partial<DrinkEntry> = {}) => entry(day, { productId: p.id, product: snapshotOf(p), ...patch });
/** One of each, a day apart, newest first as the app keeps them. */
const oneOfEach = (products: readonly Product[]) =>
  products.map((p, i) => drink(p, `2026-${String(1 + Math.floor(i / 28)).padStart(2, '0')}-${String(1 + (i % 28)).padStart(2, '0')}`)).reverse();
const unlocked = (entries: readonly DrinkEntry[]) =>
  achievementProgress(summariseCollection(entries, CATALOGUE).items).filter((a) => a.unlockedOn).map((a) => a.id);
const monsters = CATALOGUE.filter((p) => p.brand === 'Monster Energy');
const own: Product = { ...CATALOGUE[0], id: 'custom-1', brand: 'Home', name: 'Brew', isCustom: true, volumeMl: 440 };

test('achievements unlock on the find that reaches the goal', () => {
  const nine = oneOfEach(monsters.slice(0, 9));
  expect(unlocked([])).toEqual([]);
  expect(unlocked(nine)).toEqual(['first-discovery']);
  const progress = achievementProgress(summariseCollection(oneOfEach(monsters.slice(0, 12)), CATALOGUE).items);
  expect(progress.find((a) => a.id === 'monster-collector')).toMatchObject({ progress: 10, unlockedOn: '2026-01-10' });
  expect(progress.find((a) => a.id === 'variety-hunter')).toMatchObject({ progress: 12, unlockedOn: null });
  expect(unlocked(oneOfEach(CATALOGUE))).toEqual(['first-discovery', 'brand-explorer', 'monster-collector', 'variety-hunter', 'energy-expert', 'collector']);
});

test('drinking more of the same never unlocks anything', () => {
  const many = Array.from({ length: 200 }, () => drink(monsters[0], '2026-05-01'));
  expect(unlocked(many)).toEqual(['first-discovery']);
  expect(ACHIEVEMENTS.every((a) => ['products', 'brands', 'monster'].includes(a.counts))).toBe(true);
});

test('a first drink is a discovery, a second one is not', () => {
  const first = drink(monsters[0], '2026-05-01');
  expect(discoveryOf(first, [], CATALOGUE)).toMatchObject({
    discovered: 1, catalogueSize: CATALOGUE.length, inCatalogue: true, unlocked: [{ id: 'first-discovery' }],
  });
  expect(discoveryOf(drink(monsters[0], '2026-05-02'), [first], CATALOGUE)).toBeNull();
  expect(discoveryOf(drink(monsters[1], '2026-05-02'), [first], CATALOGUE)).toMatchObject({ discovered: 2, unlocked: [] });
  expect(discoveryOf(drink(own, '2026-05-02'), [first], CATALOGUE)).toMatchObject({ discovered: 1, inCatalogue: false });
});

test('sample drinks do not spoil a real discovery', () => {
  const samples = oneOfEach(monsters).map((e) => ({ ...e, isSample: true }));
  expect(summariseCollection(samples, CATALOGUE).discovered).toBe(monsters.length);
  const real = drink(monsters[0], '2026-12-01');
  expect(discoveryOf(real, samples, CATALOGUE)).toMatchObject({ discovered: 1, unlocked: [{ id: 'first-discovery' }] });
  expect(summariseCollection([real, ...samples], CATALOGUE).discovered).toBe(1);
});

test('collection figures', () => {
  const redBull = CATALOGUE.find((p) => p.brand === 'Red Bull')!;
  const summary = summariseCollection(
    [drink(redBull, '2026-03-03'), drink(redBull, '2026-03-02'), drink(monsters[1], '2026-02-01'), drink(monsters[0], '2026-01-01')], CATALOGUE);
  expect(summary.items.map((i) => i.key)).toEqual([redBull.id, monsters[1].id, monsters[0].id]);
  expect(collectionStats(summary)).toMatchObject({
    uniqueProducts: 3, brandsFound: 2, topBrand: { name: 'Monster Energy', count: 2 }, topProduct: { key: redBull.id, count: 2 },
    remaining: CATALOGUE.length - 3,
  });
  expect(completionPercent({ items: [], discovered: 71, catalogueSize: 72 })).toBe(98);
  expect(completionPercent({ items: [], discovered: 0, catalogueSize: 0 })).toBe(0);
  expect(collectionStats(summariseCollection([], CATALOGUE))).toMatchObject({ topBrand: null, topProduct: null });
});

describe('the album', () => {
  const retired = { ...monsters[2], active: false };
  const products = [own, ...CATALOGUE.map((p) => (p.id === retired.id ? retired : p))];
  const log = [
    drink(own, '2026-04-04'), drink(retired, '2026-04-03'), drink(monsters[0], '2026-04-02'),
    entry('2026-04-01', { productId: null, product: { ...snapshotOf(own), name: 'Deleted' } }),
  ];
  const album = albumItems(summariseCollection(log, products.slice(1)).items, products);
  const keys = (items: { key: string }[]) => items.map((i) => i.key);

  test('holds every catalogue drink and everything found outside it, each once', () => {
    expect(album).toHaveLength(CATALOGUE.length - 1 + 3);
    expect(new Set(keys(album)).size).toBe(album.length);
    expect(keys(filterAlbum(album, NO_ALBUM_FILTER, 'found', ''))).toEqual([monsters[0].id, own.id, retired.id, 'Home|Deleted']);
    expect(filterAlbum(album, NO_ALBUM_FILTER, 'missing', '')).toHaveLength(CATALOGUE.length - 2);
  });

  test('filters combine, and search finds deleted drinks too', () => {
    const f = { ...NO_ALBUM_FILTER, brand: 'NOCCO', flavour: 'Tropical' as const, caffeine: 'high' as const, volumeMl: 330 };
    const names = filterAlbum(album, f, 'all', '').map((i) => i.product.name);
    expect(names).toEqual(expect.arrayContaining(['Caribbean', 'Mango del Sol', 'Focus Guavo']));
    expect(names).not.toContain('Caribbean BCAA+ (caffeine free)');
    expect(names).not.toContain('Limón del Sol');
    expect(filterAlbum(album, { ...f, category: 'energy' }, 'all', '')).toEqual([]);
    expect(keys(filterAlbum(album, NO_ALBUM_FILTER, 'all', 'deleted'))).toEqual(['Home|Deleted']);
    expect(filterAlbum(album, NO_ALBUM_FILTER, 'all', 'limon').map((i) => i.product.brand)).toEqual(['NOCCO']);
  });

  test('has one page per brand, whose figures ignore the filters', () => {
    const rows = albumRows(filterAlbum(album, NO_ALBUM_FILTER, 'found', ''), album, 3);
    expect(rows).toMatchObject([
      { kind: 'page', title: 'Monster Energy', found: 1, total: monsters.length - 1 },
      { kind: 'cans', items: [{ key: monsters[0].id }] },
      { kind: 'page', title: EXTRAS, found: 3, total: 3 },
      { kind: 'cans', items: [{}, {}, {}] },
    ]);
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  });

  test('every catalogue flavour belongs to a family', () => {
    const other = CATALOGUE.filter((p) => flavourFamilies(p.flavour).includes('Other')).map((p) => p.flavour);
    expect(other.filter((f) => !/^(Mixed fruit|Coffee|Foam candy|Spritz|Sparkling wine|Vanilla|Bubble gum|Banana|Cotton candy)/.test(f))).toEqual([]);
    expect(flavourFamilies('Kiwi and lime, sugar free')).toEqual(['Citrus', 'Tropical']);
    expect(flavourFamilies('')).toEqual(['Other']);
  });
});

test('the favourite is the picked drink, or the one had most', () => {
  const log = [entry('2026-12-03'), entry('2026-12-02'), entry('2026-12-01', { productId: 'nocco-caribbean-330' })];
  expect(favouriteOf(log, CATALOGUE, null)).toMatchObject({ product: { name: 'Original Green' }, picked: false, count: 2 });
  expect(favouriteOf(log, CATALOGUE, 'nocco-caribbean-330')).toMatchObject({ product: { name: 'Caribbean' }, picked: true, count: 1 });
  expect(favouriteOf(log, CATALOGUE, 'gone')?.picked).toBe(false);
  expect(favouriteOf([log[0]], CATALOGUE, null)).toBeNull();
});

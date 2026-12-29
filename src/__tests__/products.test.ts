import { validateDrink } from '@/components/forms/useDrinkForm';
import { niceMax } from '@/components/charts/niceMax';
import { CATALOGUE } from '@/data/catalogue';
import { createSampleEntries } from '@/data/sampleEntries';
import { summariseCollection } from '@/domain/collection';
import { formatMoney, formatVolume, parseAmount } from '@/domain/format';
import { codeFor, groupByBrand, scaleCaffeine, searchProducts } from '@/domain/products';
import type { Product } from '@/domain/types';
import { applyFilter, groupByDay, NO_FILTER } from '@/features/history/filter';
import { changedYears, createEntry, defaultDraft, sortEntries } from '@/state/entryActions';

import { entry } from './fixtures';

const byId = (id: string) => CATALOGUE.find((p) => p.id === id)!;

test('the catalogue is well formed', () => {
  expect(new Set(CATALOGUE.map((p) => p.id)).size).toBe(CATALOGUE.length);
  for (const p of CATALOGUE) {
    expect(p.art.base).toMatch(/^#[0-9A-F]{6}$/);
    expect(p.art.accent).toMatch(/^#[0-9A-F]{6}$/);
    expect(p.volumeMl).toBeGreaterThan(0);
    // Typical energy drinks sit between 15 and 80 mg per 100 ml; outside that is a typo. 0 is caffeine free.
    if (p.caffeineMg) {
      expect((p.caffeineMg / p.volumeMl) * 100).toBeGreaterThan(15);
      expect((p.caffeineMg / p.volumeMl) * 100).toBeLessThanOrEqual(80);
    }
  }
  // Two drinks of one brand and size need different names and letters on the can.
  for (const of of [(p: Product) => p.name, (p: Product) => p.code]) {
    const seen = CATALOGUE.map((p) => `${p.brand} ${p.volumeMl} ${of(p)}`);
    expect(seen.filter((s, i) => seen.indexOf(s) !== i)).toEqual([]);
  }
  expect(CATALOGUE.filter((p) => p.caffeineMg === 0).every((p) => p.name.includes('caffeine free'))).toBe(true);
  expect(byId('monster-original-green-500').caffeineMg).toBe(160);
  expect(byId('red-bull-original-250').caffeineMg).toBe(80);
});

test('caffeine scales with can size and stays unknown when unknown', () => {
  expect(scaleCaffeine({ caffeineMg: 160, volumeMl: 500 }, 330)).toBe(105.6);
  expect(scaleCaffeine({ caffeineMg: 180, volumeMl: 330 }, 330)).toBe(180);
  expect(scaleCaffeine({ caffeineMg: 0, volumeMl: 330 }, 500)).toBe(0);
  expect(scaleCaffeine({ caffeineMg: null, volumeMl: 330 }, 500)).toBeNull();
});

test('search ignores accents, case and word order', () => {
  expect(searchProducts(CATALOGUE, 'limon nocco', null).map((p) => p.name)).toEqual(['Limón del Sol']);
  expect(searchProducts(CATALOGUE, 'PARON clean', null).map((p) => p.name)).toEqual(['Päron', 'Päron/Äpple', 'Sav:D Päron']);
  expect(searchProducts(CATALOGUE, '', 'Red Bull')).toHaveLength(19);
  expect(searchProducts(CATALOGUE, 'mango', 'Red Bull')).toHaveLength(0);
});

test('drinks added later are listed with their brand', () => {
  const [monster, redBull] = [byId('monster-original-green-500'), byId('red-bull-original-250')];
  const added = byId('monster-bad-apple-500');
  expect(groupByBrand([monster, redBull, added])).toEqual([monster, added, redBull]);
  expect(groupByBrand(CATALOGUE)).toEqual(CATALOGUE);
});

test('entries keep their own values when the catalogue changes', () => {
  const product = { ...byId('monster-mango-loco-500') };
  const logged = createEntry(product, defaultDraft(product, 'SEK', [], new Date(2026, 11, 24, 23, 50)), 'SEK');
  product.caffeineMg = 999;
  product.name = 'Renamed';
  expect(logged).toMatchObject({ localDate: '2026-12-24', localTime: '23:50', caffeineMg: 160, product: { name: 'Mango Loco' } });
});

test('only the years that changed are saved', () => {
  const a = entry('2025-12-31');
  const b = entry('2026-01-01');
  expect(changedYears([a, b], [a, b])).toEqual([]);
  expect(changedYears([a, b], [a])).toEqual(['2026']);
  expect(changedYears([a, b], [{ ...a, localDate: '2024-05-01' }, b]).sort()).toEqual(['2024', '2025']);
});

test('sample drinks are believable, repeatable and never in the future', () => {
  const log = createSampleEntries(CATALOGUE, '2026-12-25', '11:00');
  expect(log).toEqual(createSampleEntries(CATALOGUE, '2026-12-25', '11:00'));
  expect(log.length).toBeGreaterThan(80);
  expect(log.every((e) => e.isSample && (e.localDate < '2026-12-25' || e.localTime <= '11:00'))).toBe(true);
  expect(new Set(log.map((e) => e.id)).size).toBe(log.length);
});

test('the collection counts each product once and custom drinks as extras', () => {
  const custom = { productId: 'custom-1', product: { ...entry('2026-01-01').product, name: 'Mine' } };
  const c = summariseCollection([entry('2026-03-01'), entry('2026-01-05'), entry('2026-02-01', custom)], CATALOGUE);
  expect(c).toMatchObject({ discovered: 1, catalogueSize: CATALOGUE.length });
  expect(c.items).toHaveLength(2);
  expect(c.items.find((i) => i.product.name === 'Original Green')).toMatchObject({ count: 2, firstDate: '2026-01-05', lastDate: '2026-03-01' });
});

test('history filters combine and days group newest first', () => {
  const log = sortEntries([
    entry('2026-11-30'), entry('2026-12-01', { localTime: '08:00' }), entry('2026-12-01', { localTime: '15:00' }), entry('2025-12-01'),
  ]);
  expect(applyFilter(log, NO_FILTER, '2026-12')).toHaveLength(2);
  expect(applyFilter(log, { ...NO_FILTER, period: { kind: 'year', year: '2026' } }, '2026-12')).toHaveLength(3);
  expect(applyFilter(log, { ...NO_FILTER, period: { kind: 'range', from: '2025-12-01', to: '2026-11-30' } }, '')).toHaveLength(2);
  expect(applyFilter(log, { ...NO_FILTER, period: { kind: 'all' }, brand: 'NOCCO' }, '')).toHaveLength(0);
  const days = groupByDay(log);
  expect(days.map((d) => d.date)).toEqual(['2026-12-01', '2026-11-30', '2025-12-01']);
  expect(days[0].data.map((e) => e.localTime)).toEqual(['15:00', '08:00']);
});

test('the drink form explains what is wrong and accepts Swedish decimals', () => {
  const form = { volume: '330', caffeine: '', price: '21,90', time: '9:30', date: '2026-12-25' };
  expect(validateDrink(form, '2026-12-25', '12:00').draft).toEqual({
    localDate: '2026-12-25', localTime: '09:30', volumeMl: 330, caffeineMg: null, price: 21.9,
  });
  expect(validateDrink({ ...form, time: '13:00' }, '2026-12-25', '12:00').errors.time).toBeDefined();
  expect(validateDrink({ ...form, time: '13:00', date: '2026-12-24' }, '2026-12-25', '12:00').errors).toEqual({});
  expect(Object.keys(validateDrink({ ...form, volume: '0', caffeine: 'x', price: '-1', time: '99' }, '', '').errors)).toHaveLength(4);
});

test('formatting', () => {
  expect(parseAmount('  ')).toBeNull();
  expect(parseAmount('1.2.3')).toBeUndefined();
  expect(formatMoney(1234.5, 'SEK')).toBe('1\u00a0234.50\u00a0kr');
  expect(formatVolume(1330)).toBe('1.3\u00a0l');
  expect(codeFor('mango loco')).toBe('ML');
  expect(codeFor('')).toBe('?');
  expect([0, 1, 7, 160, 420, 1000].map(niceMax)).toEqual([1, 1, 8, 200, 500, 1000]);
});

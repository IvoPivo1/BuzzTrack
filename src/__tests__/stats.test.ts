import {
  activeDays, averages, buckets, byWeekday, inRange, mostActiveMonth, peak, priciest, rankBrands, rankProducts, resolveRange, totals,
} from '@/domain/stats';

import { entry } from './fixtures';

const nocco = {
  productId: 'nocco-caribbean-330', volumeMl: 330, caffeineMg: 180, price: 21.9,
  product: { ...entry('2026-01-01').product, brand: 'NOCCO', name: 'Caribbean' },
};

test('totals add up and keep unknown values apart', () => {
  const t = totals([entry('2026-12-01'), entry('2026-12-01', nocco), entry('2026-12-02', { caffeineMg: null, price: null })]);
  expect(t).toEqual({ drinks: 3, caffeineMg: 340, volumeMl: 1330, spend: 39.8, unknownCaffeine: 1, unknownPrice: 1 });
});

test('zero caffeine and a free drink are known values', () => {
  const t = totals([entry('2026-12-01', { caffeineMg: 0, price: 0 })]);
  expect(t).toMatchObject({ unknownCaffeine: 0, unknownPrice: 0, spend: 0 });
  expect(averages(t, 1).pricePerDrink).toBe(0);
});

test('money does not drift over many additions', () => {
  expect(totals(Array.from({ length: 1000 }, () => entry('2026-01-01', { price: 0.1 }))).spend).toBe(100);
});

test('periods respect year boundaries', () => {
  const log = [entry('2025-12-31'), entry('2026-01-01'), entry('2026-12-31')];
  expect(inRange(log, resolveRange('year', '2026-12-31', log))).toHaveLength(2);
  expect(resolveRange('week', '2027-01-01', log)).toEqual({ from: '2026-12-28', to: '2027-01-01' });
  expect(resolveRange('sixMonths', '2026-03-10', log).from).toBe('2025-10-01');
  expect(resolveRange('all', '2026-12-31', log).from).toBe('2025-12-31');
});

test('averages use price known drinks and only days since the first entry', () => {
  const range = { from: '2026-01-01', to: '2026-12-25' };
  expect(activeDays(range, '2026-12-16')).toBe(10);
  expect(activeDays(range, '2025-05-01')).toBe(359);
  expect(activeDays(range, null)).toBe(0);
  const a = averages(totals([entry('2026-12-20', { price: 20 }), entry('2026-12-21', { price: null })]), 10);
  expect(a).toMatchObject({ perDay: 0.2, pricePerDrink: 20 });
  expect(a.perWeek).toBeCloseTo(1.4);
  expect(averages(totals([]), 0)).toMatchObject({ perDay: 0, pricePerDrink: null });
});

test('chart buckets always add up to the period total', () => {
  const log = [entry('2026-12-21'), entry('2026-12-25'), entry('2026-12-25'), entry('2026-07-02'), entry('2024-02-01')];
  const sumOf = (key: Parameters<typeof buckets>[0]) => buckets(key, 'drinks', log, '2026-12-25').reduce((n, b) => n + b.value, 0);
  expect(sumOf('week')).toBe(3);
  expect(sumOf('month')).toBe(3);
  expect(sumOf('sixMonths')).toBe(4);
  expect(sumOf('year')).toBe(4);
  expect(sumOf('all')).toBe(5);
  expect(buckets('week', 'drinks', log, '2026-12-25')).toHaveLength(7);
  expect(buckets('month', 'caffeine', log, '2026-12-25')[24]).toMatchObject({ key: '2026-12-25', value: 320 });
  expect(buckets('year', 'drinks', log, '2026-12-25')).toHaveLength(12);
  expect(buckets('all', 'drinks', log, '2026-12-25').map((b) => b.key)).toEqual(['2024', '2025', '2026']);
});

test('rankings share out to 100% and break ties by name', () => {
  const log = [entry('2026-12-01'), entry('2026-12-02', nocco), entry('2026-12-03', nocco)];
  const brands = rankBrands(log);
  expect(brands.map((b) => [b.label, b.count, b.spend])).toEqual([['NOCCO', 2, 43.8], ['Monster Energy', 1, 17.9]]);
  expect(brands.reduce((n, b) => n + b.share, 0)).toBeCloseTo(1);
  expect(rankProducts(log.slice(0, 2)).map((p) => p.label)).toEqual(['Caribbean', 'Original Green']);
});

test('peaks: weekday, month and price, and nothing at all when empty', () => {
  const log = [entry('2026-12-25'), entry('2026-12-18'), entry('2026-11-02', { price: 40 })];
  expect(peak(byWeekday(log))).toMatchObject({ title: 'Friday', value: 2 });
  expect(mostActiveMonth(log)).toMatchObject({ title: 'December 2026', value: 2 });
  expect(priciest(log)?.price).toBe(40);
  expect(peak(byWeekday([]))).toBeNull();
  expect(mostActiveMonth([])).toBeNull();
  expect(priciest([entry('2026-01-01', { price: null })])).toBeNull();
});

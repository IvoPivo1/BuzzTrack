import { CATALOGUE } from '@/data/catalogue';
import { createSampleEntries } from '@/data/sampleEntries';
import { compareYears, loggedYears, monthsOf } from '@/domain/compare';
import { buildWrapped, freshMonth, slidesOf, wrappedMonths, wrappedYears } from '@/domain/wrapped';
import { factsOf, spokenOf, textOf } from '@/features/wrapped/text';

import { entry } from './fixtures';

const TODAY = '2026-12-25';
const nocco = { productId: 'nocco-caribbean-330', product: { ...entry('2026-01-01').product, brand: 'NOCCO', name: 'Caribbean' } };
const build = (log: Parameters<typeof buildWrapped>[0], year = '2026', today = TODAY) => {
  const w = buildWrapped(log, CATALOGUE, year, today, 'SEK');
  if (!w) throw new Error('expected a recap');
  return w;
};

test('a year needs three drinks', () => {
  expect(buildWrapped([entry('2026-12-01'), entry('2026-12-02')], CATALOGUE, '2026', TODAY, 'SEK')).toBeNull();
  expect(buildWrapped([], CATALOGUE, '2026', TODAY, 'SEK')).toBeNull();
  expect(build([entry('2026-12-01'), entry('2026-12-01'), entry('2026-12-02')]).totals.drinks).toBe(3);
});

test('years never leak into each other', () => {
  const log = [entry('2025-12-31'), entry('2026-01-01'), entry('2026-06-01'), entry('2026-12-31'), entry('2027-01-01')];
  const w = build(log, '2026', '2027-01-02');
  expect(w.totals.drinks).toBe(3);
  expect(w).toMatchObject({ running: false, through: '2026-12-31', days: 365 });
  expect(w.dots).toHaveLength(365);
  expect(w.months.reduce((n, m) => n + m.value, 0)).toBe(3);
});

test('the figures come from the log', () => {
  const w = build([entry('2026-12-10'), entry('2026-12-10'), entry('2026-12-20', nocco), entry('2026-11-01', { price: null, caffeineMg: null })]);
  expect(w.totals).toMatchObject({ drinks: 4, caffeineMg: 480, volumeMl: 2000, spend: 53.7, unknownPrice: 1, unknownCaffeine: 1 });
  expect(w.brandsBySpend.map((b) => [b.label, b.count, b.spend])).toEqual([['Monster Energy', 2, 35.8], ['NOCCO', 1, 17.9]]);
  expect(w.days).toBe(55);
  expect(w.brand.item).toMatchObject({ label: 'Monster Energy', count: 3, share: 0.75 });
  expect(w.product.item.count).toBe(3);
  expect(w.productDates).toEqual({ first: '2026-11-01', last: '2026-12-10' });
  expect(w.month.item.title).toBe('December 2026');
  expect(w.collection).toMatchObject({ different: 2, newFinds: 2, discovered: 2, catalogueSize: CATALOGUE.filter((p) => p.active).length });
  expect(w.dots.find((d) => d.date === '2026-12-10')?.caffeineMg).toBe(320);
  expect(w.cans).toHaveLength(4);
  expect(textOf('money', w).rest).toContain("1 drink without a price isn't counted.");
});

test('new finds are drinks from no earlier year', () => {
  const w = build([entry('2025-05-01'), entry('2026-01-01'), entry('2026-01-02'), entry('2026-01-03', nocco)]);
  expect(w.collection).toMatchObject({ different: 2, newFinds: 1 });
});

test('ties are told as ties', () => {
  const w = build([entry('2026-12-01'), entry('2026-12-02'), entry('2026-11-01', nocco), entry('2026-11-02', nocco)]);
  expect(w.brand.tied.map((b) => b.label)).toEqual(['NOCCO']);
  expect(textOf('brand', w).rest).toContain('Level with NOCCO.');
  expect(textOf('month', w).rest).toContain('Level with December.');
});

test('no favourite is made up when nothing was repeated', () => {
  const log = CATALOGUE.slice(0, 3).map((p) => entry('2026-12-01', { productId: p.id, product: { ...entry(TODAY).product, name: p.name } }));
  const w = build(log);
  expect(textOf('product', w).main).toBe('All of them');
  expect(factsOf(w).map((f) => f.label)).not.toContain('Favourite');
});

test('slides without figures are left out', () => {
  const blank = { price: null, caffeineMg: null };
  const w = build([entry('2026-12-24', blank), entry('2026-12-24', blank), entry(TODAY, blank)]);
  expect(slidesOf(w)).toEqual(['intro', 'drinks', 'volume', 'brand', 'product', 'month', 'collection', 'summary']);
  expect(factsOf(w).map((f) => f.label)).not.toContain('Spent');
});

test('sample and real drinks never mix', () => {
  const sample = createSampleEntries(CATALOGUE, TODAY, '23:59');
  expect(build(sample)).toMatchObject({ isSample: true });
  expect(slidesOf(build(sample))).toHaveLength(11);
  expect(buildWrapped([...sample, entry(TODAY)], CATALOGUE, '2026', TODAY, 'SEK')).toBeNull();
});

test('no slide ever shows a broken figure', () => {
  const sample = createSampleEntries(CATALOGUE, TODAY, '23:59');
  for (const w of [build(sample), build(sample, '2025'), build([entry(TODAY), entry(TODAY), entry(TODAY)])]) {
    for (const id of slidesOf(w)) expect(spokenOf(id, w)).not.toMatch(/NaN|undefined|null|Infinity|\.\./);
  }
});

test('the list of years holds this year and every logged one', () => {
  const log = [entry('2024-06-01'), entry('2024-06-02'), entry('2024-06-03')];
  expect(wrappedYears(log, TODAY)).toEqual([
    { year: '2026', drinks: 0, running: true, ready: false },
    { year: '2024', drinks: 3, running: false, ready: true },
  ]);
  expect(wrappedYears(log, '2026-12-31')[0].running).toBe(false);
});

test('a running year is compared with the same stretch of the other', () => {
  const log = [entry('2025-03-01'), entry('2025-12-30'), entry('2026-02-01'), entry('2026-12-25')];
  const { sides, through } = compareYears(log, '2026', '2025', TODAY);
  expect(sides.map((s) => [s.year, s.totals.drinks])).toEqual([['2025', 1], ['2026', 2]]);
  expect(through).toBe(TODAY);
  expect(sides[0]).toMatchObject({ startsOn: '2025-03-01', days: 300 });
  expect(sides[1].startsOn).toBeNull();
  expect(monthsOf(log, '2025', 'drinks', through).reduce((n, b) => n + b.value, 0)).toBe(1);
  const whole = compareYears(log, '2025', '2026', '2027-02-01');
  expect(whole.through).toBeNull();
  expect(whole.sides.map((s) => s.totals.drinks)).toEqual([2, 2]);
  expect(loggedYears(log)).toEqual(['2026', '2025']);
});

test('a month has a short recap of its own', () => {
  const log = [entry('2026-10-05', nocco), entry('2026-11-30'), entry('2026-12-01'), entry('2026-12-02'), entry('2026-12-02', nocco)];
  const w = build(log, '2026-12');
  expect(w).toMatchObject({ kind: 'month', name: 'December', running: true, through: TODAY, days: 25 });
  expect(w.totals.drinks).toBe(3);
  expect(w.dots).toHaveLength(25);
  expect(w.collection).toMatchObject({ different: 2, newFinds: 0 });
  expect(slidesOf(w)).toEqual(['intro', 'drinks', 'caffeine', 'money', 'product', 'summary']);
  for (const id of slidesOf(w)) expect(spokenOf(id, w)).not.toMatch(/NaN|undefined|null|year|\.\./);
  expect(factsOf(w).map((f) => f.label)).not.toContain('Top month');
  expect(build(log, '2026-12', '2026-12-31').running).toBe(false);
  expect(build(log, '2026-12', '2027-01-03')).toMatchObject({ running: false, through: '2026-12-31', days: 31 });
});

test('Home points at last month for a week', () => {
  const log = [entry('2026-12-01'), entry('2026-12-02'), entry('2026-12-03'), entry('2026-11-03')];
  expect(wrappedMonths(log, TODAY)).toEqual([{ month: '2026-12', drinks: 3, running: true }]);
  expect(freshMonth(log, '2027-01-01')).toBe('2026-12');
  expect(freshMonth(log, '2027-01-07')).toBe('2026-12');
  expect(freshMonth(log, '2027-01-08')).toBeNull();
  expect(freshMonth(log, '2026-12-02')).toBeNull();
  expect(freshMonth(log.map((e) => ({ ...e, isSample: true })), '2027-01-01')).toBeNull();
});

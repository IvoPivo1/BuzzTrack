import { rangeLabel, sameDayInYear } from '@/domain/dates';
import { buckets, fullRange, groupsFor, periodTitle, previousRange, rankBrands, resolveRange, totals } from '@/domain/stats';
import { differencePhrase } from '@/features/metrics';

import { entry } from './fixtures';

const TODAY = '2026-12-25'; // a Friday
const log = [entry('2024-02-01'), entry('2025-12-20'), entry('2026-03-31'), entry('2026-11-30'), entry(TODAY)];

test('stepping back gives whole earlier periods', () => {
  expect(resolveRange('week', TODAY, log, 1)).toEqual({ from: '2026-12-14', to: '2026-12-20' });
  expect(resolveRange('month', TODAY, log, 10)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  expect(resolveRange('sixMonths', TODAY, log, 1)).toEqual({ from: '2026-01-01', to: '2026-06-30' });
  expect(resolveRange('year', TODAY, log, 1)).toEqual({ from: '2025-01-01', to: '2025-12-31' });
  expect(fullRange('week', TODAY, log)).toEqual({ from: '2026-12-21', to: '2026-12-27' });
});

test('a running period is compared with the same days of the one before', () => {
  expect(previousRange('week', TODAY, log)).toEqual({ from: '2026-12-14', to: '2026-12-18' });
  expect(previousRange('month', TODAY, log)).toEqual({ from: '2026-11-01', to: '2026-11-25' });
  expect(previousRange('year', TODAY, log)).toEqual({ from: '2025-01-01', to: TODAY.replace('2026', '2025') });
  expect(previousRange('month', TODAY, log, 1)).toEqual({ from: '2026-10-01', to: '2026-10-31' });
  // 30 days into March there are only 28 in February.
  expect(previousRange('month', '2026-03-30', log)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
});

test('there is no comparison with a period the log only partly covers', () => {
  expect(previousRange('month', TODAY, [entry('2026-11-05'), entry(TODAY)])).toBeNull();
  expect(previousRange('all', TODAY, log)).toBeNull();
  expect(previousRange('week', TODAY, [])).toBeNull();
});

test('every way of grouping adds up to the same total', () => {
  for (const key of ['week', 'month', 'sixMonths', 'year', 'all'] as const) {
    for (const back of key === 'all' ? [0] : [0, 1, 2]) {
      const total = totals(log.filter((e) => {
        const r = resolveRange(key, TODAY, log, back);
        return e.localDate >= r.from && e.localDate <= r.to;
      })).drinks;
      for (const group of groupsFor(key, TODAY, log)) {
        expect(buckets(key, 'drinks', log, TODAY, { back, group }).reduce((n, b) => n + b.value, 0)).toBe(total);
      }
    }
  }
});

test('weeks are cut at the edges of a period', () => {
  const weeks = buckets('month', 'drinks', [entry('2026-12-01'), entry('2026-11-30')], TODAY, { group: 'week' });
  expect(weeks.map((w) => w.title)).toEqual(['1–6 Dec 2026', '7–13 Dec 2026', '14–20 Dec 2026', '21–27 Dec 2026', '28–31 Dec 2026']);
  expect(weeks[0].value).toBe(1);
  expect(buckets('year', 'drinks', log, TODAY, { group: 'week' })).toHaveLength(53);
});

test('long histories are not cut into bars too thin to read', () => {
  expect(groupsFor('all', TODAY, [entry('2026-05-01')])).toEqual(['month']);
  expect(groupsFor('all', TODAY, log)).toEqual(['year', 'month']);
  expect(groupsFor('all', TODAY, [entry('2020-01-01')])).toEqual(['year']);
});

test('names of periods', () => {
  expect(periodTitle('week', TODAY, log)).toBe('This week');
  expect(periodTitle('week', '2027-01-06', log, 1)).toBe('Last week');
  expect(periodTitle('week', '2027-01-06', log, 2)).toBe('21–27 Dec 2026');
  expect(periodTitle('sixMonths', TODAY, log)).toBe('Jul–Dec 2026');
  expect(rangeLabel('2026-12-28', '2027-01-03')).toBe('28 Dec 2026 – 3 Jan 2027');
  expect(rangeLabel('2026-11-30', '2026-12-06')).toBe('30 Nov – 6 Dec 2026');
  expect(sameDayInYear('2028-02-29', '2027')).toBe('2027-02-28');
});

test('ranking by money or caffeine leaves out what is unknown', () => {
  const nocco = { ...entry('2026-01-01').product, brand: 'NOCCO' };
  const mixed = [entry('2026-12-01', { price: null }), entry('2026-12-02', { price: 10 }), entry('2026-12-03', { product: nocco, price: 30, caffeineMg: null })];
  expect(rankBrands(mixed, 'spend').map((b) => [b.label, b.value, b.share])).toEqual([['NOCCO', 30, 0.75], ['Monster Energy', 10, 0.25]]);
  expect(rankBrands(mixed, 'caffeine').map((b) => b.label)).toEqual(['Monster Energy']);
});

test('differences are put in words', () => {
  expect(differencePhrase(5, 3, 'drinks', 'SEK')).toBe('2 drinks more than');
  expect(differencePhrase(2, 3, 'drinks', 'SEK')).toBe('1 drink fewer than');
  expect(differencePhrase(10.1, 10.1, 'spend', 'SEK')).toBe('as much as');
});

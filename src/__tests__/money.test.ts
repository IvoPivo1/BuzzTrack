import { CATALOGUE } from '@/data/catalogue';
import { formatMoney, formatPaid } from '@/domain/format';
import { inCurrency, totals } from '@/domain/stats';
import { createEntry, defaultDraft } from '@/state/entryActions';

import { entry } from './fixtures';

const product = CATALOGUE.find((p) => p.id === 'monster-original-green-500')!;

test('amounts are written the local way', () => {
  expect(formatMoney(2.5, 'EUR')).toBe('2.50\u00a0€');
  expect(formatMoney(1.5, 'GBP')).toBe('£1.50');
  expect(formatMoney(120, 'MKD')).toBe('120\u00a0den');
});

test('a price in another currency says which', () => {
  expect(formatPaid(25, 'NOK', 'NOK')).toBe('25\u00a0kr');
  expect(formatPaid(25, 'SEK', 'NOK')).toBe('25\u00a0SEK');
});

test('currencies are never added together', () => {
  const log = [entry('2026-12-01', { price: 20 }), entry('2026-12-02', { price: 2, currency: 'EUR' }), entry('2026-12-03', { price: null })];
  expect(totals(inCurrency(log, 'SEK'))).toMatchObject({ drinks: 3, spend: 20, unknownPrice: 2 });
  expect(totals(inCurrency(log, 'EUR'))).toMatchObject({ drinks: 3, spend: 2, unknownPrice: 2 });
  const same = [log[0], log[2]];
  expect(inCurrency(same, 'SEK')).toBe(same);
});

test('a Swedish shelf price is never suggested in another currency', () => {
  expect(defaultDraft(product, 'SEK', []).price).toBe(product.defaultPriceSek);
  expect(defaultDraft(product, 'EUR', [entry('2026-12-01')]).price).toBeNull();
  const log = [entry('2026-12-03', { price: null, currency: 'EUR' }), entry('2026-12-02', { price: 2.2, currency: 'EUR' }), entry('2026-12-01', { price: 3, currency: 'EUR' })];
  const draft = defaultDraft(product, 'EUR', log);
  expect(draft.price).toBe(2.2);
  expect(createEntry(product, draft, 'EUR')).toMatchObject({ price: 2.2, currency: 'EUR' });
});

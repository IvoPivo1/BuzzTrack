import type { Currency } from './types';

const NBSP = '\u00a0';

function group(n: number, decimals: number): string {
  const [whole, fraction] = Math.abs(n).toFixed(decimals).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${n < 0 ? '-' : ''}${grouped}${fraction ? `.${fraction}` : ''}`;
}

/** Up to `max` decimals, without trailing zeros. */
export function formatNumber(n: number, max = 0): string {
  const rounded = Number(n.toFixed(max));
  const decimals = Number.isInteger(rounded) ? 0 : (String(rounded).split('.')[1]?.length ?? 0);
  return group(rounded, decimals);
}

export const formatMg = (mg: number) => `${formatNumber(mg)}${NBSP}mg`;

export function formatVolume(ml: number): string {
  return ml < 1000 ? `${formatNumber(ml)}${NBSP}ml` : `${formatNumber(ml / 1000, 1)}${NBSP}l`;
}

export function formatMoney(amount: number, currency: Currency = 'SEK'): string {
  const text = Number.isInteger(Number(amount.toFixed(2))) ? group(amount, 0) : group(amount, 2);
  switch (currency) {
    case 'SEK':
      return `${text}${NBSP}kr`;
  }
}

/** For sums: öre stop mattering, and stop fitting, from 1 000 kr. */
export const formatMoneyTotal = (amount: number, currency: Currency = 'SEK') =>
  formatMoney(amount >= 1000 ? Math.round(amount) : amount, currency);

export const plural = (n: number, one: string, many = `${one}s`) => `${formatNumber(n)} ${n === 1 ? one : many}`;

/** Parses "24,90" or "24.90". Empty text is null; anything else invalid is undefined. */
export function parseAmount(input: string): number | null | undefined {
  const text = input.trim().replace(',', '.');
  if (text === '') return null;
  return /^\d+(\.\d+)?$/.test(text) ? Number(text) : undefined;
}

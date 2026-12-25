import { APP_NAME } from '@/appName';
import { toDateKey } from './dates';
import type { DrinkEntry, Preferences, Product } from './types';

export interface ExportSource {
  entries: readonly DrinkEntry[];
  customProducts: readonly Product[];
  preferences: Preferences;
}

export interface ExportFile {
  name: string;
  mimeType: string;
  /** Apple's name for the file type. */
  uti: string;
  text: string;
}

const COLUMNS = ['Date', 'Time', 'Brand', 'Drink', 'Flavour', 'Volume (ml)', 'Caffeine (mg)', 'Price', 'Currency', 'Note'];

const number = (n: number | null) => (n === null ? '' : String(n).replace('.', ','));

function cell(text: string): string {
  // A spreadsheet runs text that starts like a formula, so that gets an apostrophe in front.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

const own = (entries: readonly DrinkEntry[]) => entries.filter((e) => !e.isSample);

/**
 * One line per drink, oldest first. Semicolons, decimal commas and the byte order mark are
 * what Excel expects on a Swedish or other European computer. An unknown value stays empty.
 */
function csv({ entries }: ExportSource, now: Date): ExportFile {
  const lines = own(entries)
    .sort((a, b) => `${a.localDate} ${a.localTime}`.localeCompare(`${b.localDate} ${b.localTime}`))
    .map((e) =>
      [
        e.localDate, e.localTime, cell(e.product.brand), cell(e.product.name), cell(e.product.flavour), number(e.volumeMl),
        number(e.caffeineMg), number(e.price), e.currency, cell(e.note),
      ].join(';'),
    );
  return {
    name: `${APP_NAME.toLowerCase()}-${toDateKey(now)}.csv`,
    mimeType: 'text/csv',
    uti: 'public.comma-separated-values-text',
    text: `\ufeff${[COLUMNS.join(';'), ...lines].join('\r\n')}\r\n`,
  };
}

/** Everything the user entered, in the app's own terms. */
function json({ entries, customProducts, preferences }: ExportSource, now: Date): ExportFile {
  return {
    name: `${APP_NAME.toLowerCase()}-${toDateKey(now)}.json`,
    mimeType: 'application/json',
    uti: 'public.json',
    text: JSON.stringify(
      {
        app: APP_NAME, version: 1, exportedAt: now.toISOString(), preferences, customProducts,
        drinks: own(entries).map(({ isSample: _, ...drink }) => drink),
      },
      null,
      2,
    ),
  };
}

export const exportFiles = { csv, json };

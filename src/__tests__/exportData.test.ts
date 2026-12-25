import { APP_NAME } from '@/appName';
import { exportFiles } from '@/domain/exportData';
import { DEFAULT_PREFERENCES } from '@/domain/types';

import { entry } from './fixtures';

const now = new Date(2026, 11, 25, 12);
const source = (entries: ReturnType<typeof entry>[]) => ({ entries, customProducts: [], preferences: DEFAULT_PREFERENCES });

test('the spreadsheet lists own drinks from old to new and leaves unknown values empty', () => {
  const { name, text } = exportFiles.csv(
    source([entry('2026-02-02', { caffeineMg: null, price: null }), entry('2026-02-03', { isSample: true }), entry('2026-02-01')]), now);
  expect(name).toBe(`${APP_NAME.toLowerCase()}-2026-12-25.csv`);
  const lines = text.trim().split('\r\n');
  expect(lines).toHaveLength(3);
  expect(lines[1]).toBe('2026-02-01;12:00;Monster Energy;Original Green;Classic;500;160;17,9;SEK;');
  expect(lines[2]).toBe('2026-02-02;12:00;Monster Energy;Original Green;Classic;500;;;SEK;');
});

test('notes are quoted and can not run as a formula', () => {
  const { text } = exportFiles.csv(source([entry('2026-02-01', { note: '=1+1; "hi"\nyou' })]), now);
  expect(text).toContain(`;"'=1+1; ""hi""\nyou"`);
});

test('the full export can be read back and has no sample drinks', () => {
  const kept = entry('2026-02-01', { note: 'å' });
  const data = JSON.parse(exportFiles.json(source([kept, entry('2026-02-02', { isSample: true })]), now).text);
  expect(data.drinks).toHaveLength(1);
  expect(data.drinks[0]).toMatchObject({ id: kept.id, note: 'å', price: 17.9 });
  expect(data.preferences).toEqual(DEFAULT_PREFERENCES);
});

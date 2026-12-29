import { CATALOGUE } from '@/data/catalogue';
import { matchScan, type ScanResult } from '@/domain/scan';
import type { Product } from '@/domain/types';

import { buildRequest, parseResponse, type CatalogueLine } from '../../supabase/functions/scan-drink/recognise';

const seen = (patch: Partial<ScanResult> = {}): ScanResult => ({
  scanId: 's1', isDrink: true, productIds: [], sure: true, brand: '', name: '', flavour: '', volumeMl: null, volumeRead: false, ...patch,
});
const custom: Product = {
  ...CATALOGUE[0], id: 'custom-1', brand: 'Vitamin Well', name: 'Upgrade Boost', flavour: 'Lime', isCustom: true,
};

describe('matching a scan with products', () => {
  test('follows the order of the AI and offers the rest as alternatives', () => {
    const match = matchScan(seen({ productIds: ['monster-ultra-white-500', 'monster-zero-sugar-500'], sure: false }), CATALOGUE);
    expect(match.best?.name).toBe('Ultra White');
    expect(match.others.map((p) => p.id)).toEqual(['monster-zero-sugar-500']);
    expect(match.sure).toBe(false);
  });

  test('finds a drink the user added by its name, whatever the case and accents', () => {
    const match = matchScan(seen({ brand: 'VITAMIN WELL', name: 'Upgrade: Bóost' }), [custom, ...CATALOGUE]);
    expect(match.best).toBe(custom);
  });

  test('suggests but never picks a product by a similar name', () => {
    const match = matchScan(seen({ brand: 'NOCCO', name: 'Mango Ice' }), CATALOGUE);
    expect(match.best).toBeNull();
    expect(match.sure).toBe(false);
    expect(match.others.every((p) => p.brand === 'NOCCO')).toBe(true);
  });

  test('never crosses brands', () => {
    expect(matchScan(seen({ brand: 'Coca-Cola', name: 'Original' }), CATALOGUE).others).toEqual([]);
  });

  test('ignores retired products, unknown ids and photos without a drink', () => {
    const retired = CATALOGUE.map((p) => (p.id === 'red-bull-zero-250' ? { ...p, active: false } : p));
    expect(matchScan(seen({ productIds: ['red-bull-zero-250', 'nope'] }), retired).best).toBeNull();
    expect(matchScan(seen({ isDrink: false, productIds: ['red-bull-zero-250'] }), CATALOGUE).best).toBeNull();
  });
});

describe('talking to the vision model', () => {
  const lines: CatalogueLine[] = CATALOGUE.map((p) => ({ id: p.id, brand: p.brand, name: p.name, flavour: p.flavour, volume_ml: p.volumeMl }));
  const reply = (answer: object, status = 'completed') => ({
    status,
    output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text: JSON.stringify(answer) }] }],
  });
  const answer = {
    is_drink: true, brand: 'Red Bull', name: 'Zero', flavour: '', volume_ml: 250, volume_printed: true,
    product_ids: ['red-bull-zero-250'], sure: true,
  };

  test('asks without storing the photo and never mentions caffeine values', () => {
    const request = buildRequest('m', 'AAAA', lines);
    expect(request.store).toBe(false);
    expect(request.input[0].content[0].image_url).toBe('data:image/jpeg;base64,AAAA');
    expect(request.instructions).toContain('nocco-caribbean-330 | NOCCO | Caribbean');
    expect(request.instructions.replaceAll(/caffeine[ -]free|Extra Caffeine|extra-caffeine/g, '')).not.toMatch(/caffeine/i);
    expect(Object.keys(request.text.format.schema.properties).sort()).toEqual([...request.text.format.schema.required].sort());
  });

  test('reads a good answer', () => {
    expect(parseResponse(reply(answer), lines)).toEqual({
      isDrink: true, productIds: ['red-bull-zero-250'], sure: true, brand: 'Red Bull', name: 'Zero', flavour: '', volumeMl: 250, volumeRead: true,
    });
  });

  test('drops invented ids, repeats and impossible sizes', () => {
    const odd = { ...answer, product_ids: ['made-up', 'red-bull-zero-250', 'red-bull-zero-250', 7], volume_ml: 99999, name: 'x'.repeat(500) };
    const read = parseResponse(reply(odd), lines);
    expect(read).toMatchObject({ productIds: ['red-bull-zero-250'], volumeMl: null, volumeRead: false });
    expect(read.name).toHaveLength(80);
    expect(parseResponse(reply({ ...answer, is_drink: false }), lines).productIds).toEqual([]);
  });

  test('treats refusals and cut-off answers as failures', () => {
    expect(() => parseResponse(reply(answer, 'incomplete'), lines)).toThrow('incomplete');
    expect(() => parseResponse({ status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal' }] }] }, lines)).toThrow('no answer');
    expect(() => parseResponse(null, lines)).toThrow();
  });
});

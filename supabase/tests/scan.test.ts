/// <reference types="node" />
/**
 * The scan-drink function against a stand-in for the AI. Needs the local Supabase, with:
 *   printf 'OPENAI_API_KEY=test\nOPENAI_BASE_URL=http://host.docker.internal:8399\n' > supabase/functions/.env
 *   npx supabase functions serve
 * and the variables from sync.test.ts.
 */
import { createClient } from '@supabase/supabase-js';
import { createServer, type Server } from 'node:http';

/* eslint-disable expo/no-env-var-destructuring */
const { SUPABASE_TEST_URL: url = '', SUPABASE_TEST_KEY: key = '', SUPABASE_TEST_SECRET: secret = '' } = process.env;
const password = 'correct-horse-battery';
const JPEG = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP==';

const seenByAi: { authorization?: string; body: Record<string, any> }[] = [];
let reply: { status: number; body: object };
let ai: Server;

const says = (answer: object) => ({
  status: 200,
  body: { status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(answer) }] }] },
});
const mango = {
  is_drink: true, brand: 'Monster', name: 'Mango Loco', flavour: 'Mango', volume_ml: 500, volume_printed: true,
  product_ids: ['monster-mango-loco-500', 'invented'], sure: true,
};

describe('scan-drink', () => {
  const admin = createClient(url, secret, { auth: { persistSession: false } });
  const user = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const scan = async (body: object, client = user) => {
    const { data, error } = await client.functions.invoke('scan-drink', { body });
    if (!error) return { status: 200, body: data };
    return { status: error.context.status as number, body: await error.context.json() };
  };

  beforeAll(async () => {
    ai = createServer((request, response) => {
      let text = '';
      request.on('data', (part) => (text += part));
      request.on('end', () => {
        seenByAi.push({ authorization: request.headers.authorization, body: JSON.parse(text) });
        response.writeHead(reply.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(reply.body));
      });
    }).listen(8399, '0.0.0.0');
    const email = `scan-${Date.now()}@example.com`;
    const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    const { error } = await user.auth.signInWithPassword({ email, password });
    if (error) throw error;
  });
  afterAll(() => void ai.close());

  test('recognises a drink, records what it saw and keeps the confirmation apart', async () => {
    reply = says(mango);
    const { status, body } = await scan({ image: JPEG });
    expect(status).toBe(200);
    expect(body).toMatchObject({ isDrink: true, productIds: ['monster-mango-loco-500'], sure: true, volumeMl: 500 });
    const asked = seenByAi.at(-1)!;
    expect(asked.authorization).toBe('Bearer test');
    expect(asked.body.instructions).toContain('monster-mango-loco-500 | Monster Energy | Mango Loco');

    await user.from('drink_scans').update({ confirmed_product_id: 'monster-ultra-white-500' }).eq('id', body.scanId);
    const { data: row } = await user.from('drink_scans').select().eq('id', body.scanId).single();
    expect(row).toMatchObject({ status: 'read', confirmed_product_id: 'monster-ultra-white-500' });
    expect(row.result.productIds).toEqual(['monster-mango-loco-500']);
    expect(JSON.stringify(row)).not.toContain(JPEG);
  });

  test('says so when there is no drink, or when the AI is down', async () => {
    reply = says({ ...mango, is_drink: false });
    expect((await scan({ image: JPEG })).body).toMatchObject({ isDrink: false, productIds: [] });
    reply = { status: 401, body: { error: { code: 'invalid_api_key' } } };
    expect(await scan({ image: JPEG })).toEqual({ status: 502, body: { error: 'failed' } });
  });

  test('turns away strangers and anything that is not a JPEG, without asking the AI', async () => {
    const before = seenByAi.length;
    const stranger = createClient(url, key, { auth: { persistSession: false } });
    expect((await scan({ image: JPEG }, stranger)).status).toBe(401);
    for (const image of [undefined, 'hello', `${JPEG}"`, '/9j/'.padEnd(2_000_001, 'A')]) expect((await scan({ image })).status).toBe(400);
    expect(seenByAi).toHaveLength(before);
  });

  test('stops at the daily limit', async () => {
    reply = says(mango);
    const answers = await Promise.all(Array.from({ length: 41 }, () => scan({ image: JPEG })));
    const refused = answers.filter((a) => a.status !== 200);
    // Three scans went before this test.
    expect(refused).toHaveLength(4);
    expect(refused[0]).toEqual({ status: 429, body: { error: 'daily_limit' } });
  });
});

/**
 * POST { image: "<base64 JPEG>" } with a signed-in user's token. Answers with a scan (see
 * `ScanResult` in src/domain/scan.ts) or { error: code }. The photo is passed on to the
 * vision model and never stored.
 *
 * Secrets, set in Supabase under Edge Functions > Secrets:
 *   OPENAI_API_KEY   required
 *   SCAN_MODEL       optional, another OpenAI model
 */
import { createClient } from '@supabase/supabase-js';

import { recognise, type CatalogueLine } from './recognise.ts';

const DEFAULT_MODEL = 'gpt-6.1-terra';
/** Together these cap what a day can cost, whoever is asking. */
const SCANS_PER_USER_A_DAY = 40;
const SCANS_IN_TOTAL_A_DAY = 300;
/** The app sends about 300 kB. */
const MAX_IMAGE_CHARS = 2_000_000;
const PAGE = 1000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const answer = (status: number, body: object) => Response.json(body, { status, headers: CORS });

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS');
  const current = keys ? (JSON.parse(keys) as Record<string, string>).default : undefined;
  return current ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, secretKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function loadCatalogue(): Promise<CatalogueLine[]> {
  const lines: CatalogueLine[] = [];
  for (;;) {
    const { data, error } = await admin
      .from('products').select('id, brand, name, flavour, volume_ml').eq('active', true)
      .order('id').range(lines.length, lines.length + PAGE - 1);
    if (error) throw error;
    lines.push(...data);
    if (data.length < PAGE) return lines;
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (request.method !== 'POST') return answer(405, { error: 'bad_request' });

  const token = request.headers.get('Authorization')?.replace(/^Bearer /i, '') ?? '';
  const { data: auth } = await admin.auth.getUser(token);
  if (!auth.user) return answer(401, { error: 'signed_out' });

  const body = (await request.json().catch(() => null)) as { image?: unknown } | null;
  const image = body?.image;
  // Every JPEG starts with FF D8 FF, which is "/9j/" in base64.
  if (typeof image !== 'string' || image.length > MAX_IMAGE_CHARS || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return answer(400, { error: 'bad_request' });
  }

  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) return answer(503, { error: 'not_set_up' });
  const model = Deno.env.get('SCAN_MODEL') || DEFAULT_MODEL;

  let scanId: string | null = null;
  try {
    const { data: started, error } = await admin
      .rpc('start_scan', {
        p_user_id: auth.user.id, p_model: model, p_user_limit: SCANS_PER_USER_A_DAY, p_total_limit: SCANS_IN_TOTAL_A_DAY,
      })
      .single<{ scan_id: string | null; blocked: 'user' | 'total' | null }>();
    if (error) throw error;
    if (started.blocked) return answer(429, { error: started.blocked === 'user' ? 'daily_limit' : 'busy' });
    scanId = started.scan_id;

    const result = await recognise({ apiKey, model, baseUrl: Deno.env.get('OPENAI_BASE_URL') }, image, await loadCatalogue());
    const saved = await admin
      .from('drink_scans').update({ status: result.isDrink ? 'read' : 'no_drink', result }).eq('id', scanId);
    // The user still gets the answer. Only the record of it is missing.
    if (saved.error) console.error('scan not saved', saved.error.message);
    return answer(200, { scanId, ...result });
  } catch (error) {
    console.error('scan failed', error instanceof Error ? error.message : error);
    if (scanId) await admin.from('drink_scans').update({ status: 'failed' }).eq('id', scanId);
    return answer(502, { error: 'failed' });
  }
});

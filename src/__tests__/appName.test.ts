import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { APP_NAME } from '@/appName';

const read = (file: string) => readFileSync(join(__dirname, '../..', file), 'utf8');

// These can't import the name, so they have to be changed by hand with app.json.
test('files outside the app code use the current name', () => {
  expect(JSON.parse(read('public/manifest.webmanifest'))).toMatchObject({ name: APP_NAME, short_name: APP_NAME });
  expect(read('public/index.html')).toContain(`name="apple-mobile-web-app-title" content="${APP_NAME}"`);
  expect(read('site/index.html')).toContain(`<title>${APP_NAME}`);
  for (const template of ['confirmation', 'recovery']) expect(read(`supabase/templates/${template}.html`)).toContain(`>${APP_NAME}<`);
  expect(read('supabase/config.jsonc').split(`"Your ${APP_NAME} code:`)).toHaveLength(3);
  for (const page of ['privacy', 'delete-account', 'support']) expect(read(`public/${page}.html`)).toContain(`| ${APP_NAME}</title>`);
});

/**
 * Builds everything buzzotek.app serves into dist:
 *   /      the promo page from site/, and the files in public/ (icons and the pages the stores link to)
 *   /app   the web version of the app
 * Run with `npm run build:web`. vercel.json sends the app's old addresses to the new ones.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
rmSync(`${root}dist`, { recursive: true, force: true });
execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist/app'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, WEB_BASE_URL: '/app' },
});
// Expo puts public/ next to the app. index.html is the app's own page, the rest belongs at the top.
for (const file of readdirSync(`${root}public`)) {
  if (file !== 'index.html') renameSync(`${root}dist/app/${file}`, `${root}dist/${file}`);
}
cpSync(`${root}site`, `${root}dist`, { recursive: true });

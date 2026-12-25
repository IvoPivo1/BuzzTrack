/**
 * Writes the two web pages the app stores ask for: the privacy policy and how to delete an
 * account. The policy text comes from src/domain/privacy.ts. Run with `npm run site`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { privacyPolicy, PRIVACY_UPDATED } from '../src/domain/privacy.ts';

const { name } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).expo;
const docs = fileURLToPath(new URL('../docs/', import.meta.url));
const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const page = (title, body) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} | ${name}</title>
<style>
:root { color-scheme: light dark; --back: #F7F7FA; --text: #15151F; --muted: #5D5D72; }
@media (prefers-color-scheme: dark) { :root { --back: #15151F; --text: #F7F7FA; --muted: #ABABC0; } }
body { margin: 0; background: var(--back); color: var(--text); font: 17px/1.55 system-ui, sans-serif; }
header { background: #C6F36A; color: #15151F; padding: 32px 20px; border-radius: 0 0 36px 36px; }
header p { margin: 0; font-weight: 700; }
header h1 { margin: 4px 0 0; font-size: 32px; line-height: 1.2; }
header > *, main { max-width: 640px; margin-left: auto; margin-right: auto; }
main { padding: 8px 20px 48px; }
h2 { margin: 32px 0 8px; font-size: 20px; }
a { color: inherit; }
small { color: var(--muted); }
</style>
</head>
<body>
<header><p>${name}</p><h1>${title}</h1></header>
<main>
${body}
</main>
</body>
</html>
`;

writeFileSync(
  `${docs}privacy.html`,
  page(
    'Privacy policy',
    [
      ...privacyPolicy(name).map(({ title, text }) => `<h2>${escape(title)}</h2>\n${text.map((t) => `<p>${escape(t)}</p>`).join('\n')}`),
      '<p><a href="delete-account.html">How to delete your account</a></p>',
      `<p><small>Updated ${PRIVACY_UPDATED}</small></p>`,
    ].join('\n'),
  ),
);
writeFileSync(
  `${docs}delete-account.html`,
  page(
    'Delete your account',
    `<h2>In the app</h2>
<p>Open your profile from the Home screen, scroll to "Your data" and choose "Delete my account". The account and everything in it is erased at once: your email address, drinks, own products, collection, scan results, friends, name, picture and settings.</p>
<p>To keep the account and erase only your log and settings, choose "Delete all my data" instead.</p>
<h2>Without the app</h2>
<p>Write to the contact address on ${name}'s page in the App Store or Google Play, from the email address of the account, and ask for it to be deleted.</p>
<h2>What remains</h2>
<p>Nothing in the account. The number of scans made that day is kept without a name until the next day, to limit costs. Any backups of the database disappear on their own schedule.</p>
<p><a href="privacy.html">Privacy policy</a></p>`,
  ),
);
console.log('Pages written to docs/privacy.html and docs/delete-account.html');

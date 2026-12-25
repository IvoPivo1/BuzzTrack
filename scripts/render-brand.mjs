/**
 * Renders the logo files and app icons from the paths in
 * src/components/brand/mark.ts. Run with `npm run brand` after changing the mark.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = readFileSync(`${root}src/components/brand/mark.ts`, 'utf8');
const pathOf = (name) => new RegExp(`${name} =\\s*'([^']+)'`).exec(source)[1];
const can = pathOf('MARK_CAN');
const bolt = pathOf('MARK_BOLT');

const LIME = '#C6F36A';
const NIGHT = '#15151F';

/** @param scale share of the canvas the 200-unit mark covers */
function svg({ size = 1024, scale, canColor, boltColor, background }) {
  const side = size * scale;
  const at = (size - side) / 2;
  const field = background ? `<rect width="${size}" height="${size}" fill="${background}"/>` : '';
  // A mask cuts the bolt out, so transparent files show what is behind them.
  const cut = boltColor
    ? `<path d="${can}" fill="${canColor}"/><path d="${bolt}" fill="${boltColor}"/>`
    : `<mask id="m"><rect width="200" height="200" fill="#fff"/><path d="${bolt}" fill="#000"/></mask><path d="${can}" fill="${canColor}" mask="url(#m)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${field}<g transform="translate(${at} ${at}) scale(${side / 200})">${cut}</g></svg>`;
}

mkdirSync(`${root}assets/brand`, { recursive: true });
mkdirSync(`${root}assets/images`, { recursive: true });
mkdirSync(`${root}public`, { recursive: true });

const marks = {
  'mark-night': svg({ scale: 1, canColor: NIGHT }),
  'mark-lime': svg({ scale: 1, canColor: LIME }),
};
for (const [name, text] of Object.entries(marks)) writeFileSync(`${root}assets/brand/${name}.svg`, text);

const png = (name, options, size, folder = 'assets/images') =>
  sharp(Buffer.from(svg(options))).resize(size, size).png().toFile(`${root}${folder}/${name}.png`);
const icon = { scale: 0.8, canColor: NIGHT, boltColor: LIME, background: LIME };

await Promise.all([
  png('icon', icon, 1024),
  // Android masks adaptive icons to the middle 66%.
  png('android-icon-foreground', { scale: 0.56, canColor: NIGHT }, 1024),
  png('android-icon-monochrome', { scale: 0.56, canColor: '#FFFFFF' }, 1024),
  // Android shows only the shape, in one colour.
  png('android-icon-notification', { scale: 0.9, canColor: '#FFFFFF' }, 96),
  png('splash-icon', { scale: 1, canColor: NIGHT }, 1024),
  png('favicon', { scale: 0.92, canColor: NIGHT, boltColor: LIME, background: LIME }, 64),
  // For the web version on a phone's Home Screen. Android cuts these to its own shape.
  png('apple-touch-icon', icon, 180, 'public'),
  png('icon-192', { ...icon, scale: 0.62 }, 192, 'public'),
  png('icon-512', { ...icon, scale: 0.62 }, 512, 'public'),
]);
console.log('Brand files written to assets/brand, assets/images and public');

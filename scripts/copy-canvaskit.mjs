/** The browser version draws charts with CanvasKit, which must sit next to the page. */
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const skia = createRequire(createRequire(import.meta.url).resolve('@shopify/react-native-skia/package.json'));
mkdirSync(`${root}public`, { recursive: true });
copyFileSync(skia.resolve('canvaskit-wasm/bin/full/canvaskit.wasm'), `${root}public/canvaskit.wasm`);

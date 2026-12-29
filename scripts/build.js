/** Build. Three separate Vite passes, because the three targets have
 *  genuinely different output formats:
 *
 *    popup       — an HTML entry with React and CSS
 *    content.js  — must be a single IIFE; content scripts cannot be ES modules
 *    background  — an ES module ("type": "module" in the manifest)
 *
 *  Then the static files in public/ are copied over the top.
 */
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const watch = process.argv.includes('--watch');

const shared = {
  configFile: false,
  logLevel: 'warn',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
};

async function buildPopup() {
  await build({
    ...shared,
    root: resolve(root, 'src/popup'),
    base: './',
    plugins: [react(), tailwind()],
    build: {
      outDir: resolve(dist, 'popup'),
      emptyOutDir: true,
      target: 'chrome110',
      rollupOptions: { input: resolve(root, 'src/popup/index.html') },
      watch: watch ? {} : null,
    },
  });
}

async function buildScript(name, entry, format) {
  await build({
    ...shared,
    plugins: [],
    build: {
      outDir: dist,
      emptyOutDir: false,
      target: 'chrome110',
      copyPublicDir: false,
      lib: {
        entry: resolve(root, entry),
        formats: [format],
        name: 'ApplyTrack',
        fileName: () => `${name}.js`,
      },
      watch: watch ? {} : null,
    },
  });
}

/** Pin the extension ID.
 *
 *  Chrome derives an unpacked extension's ID from the absolute path of its
 *  folder. Move or rename the folder and the ID changes, which means a fresh,
 *  empty chrome.storage — the saved applications look deleted. A "key" in the
 *  manifest fixes the ID instead, so the data survives moving the folder,
 *  reinstalling, and anyone else loading the same zip.
 *
 *  key.txt is generated once by `npm run keygen` and is NOT committed; without
 *  it the build still works, it just falls back to path-derived IDs.
 */
async function pinExtensionId() {
  let key;
  try {
    key = (await readFile(resolve(root, 'key.txt'), 'utf8')).trim();
  } catch {
    console.warn('! no key.txt — the extension ID will change if you move dist/. Run: npm run keygen');
    return;
  }
  const file = resolve(dist, 'manifest.json');
  const manifest = JSON.parse(await readFile(file, 'utf8'));
  // "key" has to sit next to "name" for readability; order is otherwise free.
  await writeFile(file, `${JSON.stringify({ ...manifest, key }, null, 2)}\n`);
}

async function main() {
  await rm(dist, { recursive: true, force: true });
  await mkdir(dist, { recursive: true });

  await buildPopup();
  await buildScript('content', 'src/content/index.js', 'iife');
  await buildScript('background', 'src/background/index.js', 'es');

  await cp(resolve(root, 'public'), dist, { recursive: true });
  await pinExtensionId();

  console.log(`✔ built to ${dist}${watch ? ' (watching)' : ''}`);
  console.log('  Load it: chrome://extensions → Developer mode → Load unpacked → dist/');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

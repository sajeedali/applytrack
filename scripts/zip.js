/** Package the build.
 *
 *    npm run zip          -> applytrack-<version>.zip         (share directly)
 *    npm run zip:store    -> applytrack-<version>-store.zip   (Chrome Web Store)
 *
 *  The only difference is the manifest "key". Keep it for a zip you hand to
 *  someone: it pins the extension ID, so their saved applications survive
 *  moving the folder or installing a newer zip over the top. Drop it for the
 *  store, which assigns the ID itself from the key it holds for your account —
 *  an uploaded "key" is at best redundant and at worst a rejected upload.
 */
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const forStore = process.argv.includes('--store');

const { version } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const stage = resolve(root, 'build-stage');
const out = resolve(root, `applytrack-${version}${forStore ? '-store' : ''}.zip`);

await rm(stage, { recursive: true, force: true });
await cp(resolve(root, 'dist'), stage, { recursive: true });

if (forStore) {
  const file = resolve(stage, 'manifest.json');
  const { key, ...manifest } = JSON.parse(await readFile(file, 'utf8'));
  await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
}

await rm(out, { force: true });
execFileSync('zip', ['-qr', out, '.'], { cwd: stage });
await rm(stage, { recursive: true, force: true });

console.log(`${out.replace(`${root}/`, '')}${forStore ? '  (no manifest key — for upload)' : '  (ID pinned — for sharing)'}`);

/** Generate the key that pins this extension's ID (run once).
 *
 *  Writes key.pem (private, never commit) and key.txt (the public half that
 *  the build injects into the manifest). Everyone who loads the resulting
 *  build gets the same extension ID, so their saved data survives the folder
 *  moving or the extension being reinstalled.
 */
import { generateKeyPairSync, createHash } from 'node:crypto';
import { existsSync, writeFileSync, chmodSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pem = resolve(root, 'key.pem');

if (existsSync(pem) && !process.argv.includes('--force')) {
  console.error('key.pem already exists. Re-running would change the extension ID and orphan');
  console.error('everyone’s saved data. Use --force only if you mean it.');
  process.exit(1);
}

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const der = publicKey.export({ type: 'spki', format: 'der' });

writeFileSync(pem, privateKey.export({ type: 'pkcs8', format: 'pem' }));
chmodSync(pem, 0o600);
writeFileSync(resolve(root, 'key.txt'), `${der.toString('base64')}\n`);

// Chrome's ID: sha256 of the public key, first 16 bytes, nibbles mapped 0-f to a-p.
const id = [...createHash('sha256').update(der).digest().subarray(0, 16)]
  .flatMap((b) => [b >> 4, b & 15])
  .map((n) => String.fromCharCode(97 + n))
  .join('');

console.log(`key.pem + key.txt written\nextension id: ${id}`);

// Binary assets are stored as base64 text in assets-b64/ (so they can travel through text-only tooling).
// This restores them into public/ before dev/build. Safe to run repeatedly.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
const src = 'assets-b64';
let n = 0;
for (const f of readdirSync(src)) {
  if (!f.endsWith('.b64')) continue;
  const rel = f.slice(0, -4).replaceAll('__', '/'); // sprites__dad.webp -> sprites/dad.webp
  const out = join('public', rel);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(readFileSync(join(src, f), 'utf8').trim(), 'base64'));
  n++;
}
console.log('decoded ' + n + ' binary assets into public/');

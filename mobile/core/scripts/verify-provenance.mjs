import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('provenance.json', root), 'utf8'));
for (const [file, expected] of Object.entries(manifest.files)) {
  const actual = createHash('sha256').update(readFileSync(new URL(file, root))).digest('hex');
  if (actual !== expected) throw new Error('Provenance mismatch: ' + file);
}
process.stdout.write(JSON.stringify({
  event: 'mobile_core_provenance_verified',
  sourceCommit: manifest.sourceCommit,
  files: Object.keys(manifest.files).length,
}) + '\n');

// Local audit only. No path from this command to a database or public asset.
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { inspect } from './curated';

const bytes = readFileSync('artifacts/rights/similar.json.gz');
const sha256 = createHash('sha256').update(bytes).digest('hex');
assert.equal(sha256, '393e5f01166b64a7a931c7f169ceee287ee51f17ced0e4d437338d7c9f32322c');
const dump = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(gunzipSync(bytes)));
const candidate = inspect(dump.data);
assert.deepEqual(candidate.stats, { headings: 2102, entries: 4307, groups: 1349, ranges: 32, ids: 2123 });
const status = 'Private candidate only. Ayah table mapping and accuracy review pending.';
writeFileSync(
  'artifacts/rights/notes-candidate.json',
  JSON.stringify(
    {
      credit: 'Mutashabihat data: Quranpedia.net (https://quranpedia.net), dump version 2026-12-12.',
      status,
      sha256,
      ...candidate,
    },
    null,
    2,
  ),
  { mode: 0o600 },
);
console.log(status, candidate.stats);

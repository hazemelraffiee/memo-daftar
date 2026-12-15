#!/usr/bin/env node
// Verifies the bundled fonts byte for byte against assets/fonts/SHA256SUMS.
// The KFGQPC font license forbids modification, so a changed hash fails the gate.
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../assets/fonts/', import.meta.url).pathname;
const lines = readFileSync(join(dir, 'SHA256SUMS'), 'utf8').trim().split('\n');
let bad = 0;
for (const line of lines) {
  const [hash, file] = line.split(/\s+\*?/);
  const path = join(dir, file);
  if (!existsSync(path)) {
    console.error(`missing: ${file}`);
    bad++;
    continue;
  }
  const got = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (got !== hash) {
    console.error(`hash mismatch: ${file}\n  want ${hash}\n  got  ${got}`);
    bad++;
  }
}
for (const lic of ['kfgqpc/LICENSE.txt', 'ibm-plex-sans-arabic/OFL.txt']) {
  if (!existsSync(join(dir, lic))) {
    console.error(`missing license: ${lic}`);
    bad++;
  }
}
if (bad) process.exit(1);
console.log(`fonts OK: ${lines.length} files match SHA256SUMS`);

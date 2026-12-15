#!/usr/bin/env node
// The P0 rendering spike reads src/dev/spike/fixture.json, which is gitignored: real Quran word data may not be
// committed until P1 settles its sources (DECISIONS P0-28). If the file is missing (fresh clone, CI), this writes a
// SYNTHETIC stand-in with the same shape and size: pseudo-words built from Arabic letters and marks. It is not Quran
// text and must never be shown as such. Runs on postinstall; a real local fixture is never overwritten.
//
//   node scripts/spike/ensure-fixture.mjs
import { existsSync, writeFileSync } from 'node:fs';

const target = new URL('../../src/dev/spike/fixture.json', import.meta.url);
if (existsSync(target)) process.exit(0);

// Deterministic PRNG (mulberry32) so every clone gets the same file.
let seed = 0x6d656d6f;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (s) => s[Math.floor(rand() * s.length)];
const letters = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي';
const marks = 'َُِْ';
const word = () => {
  const n = 2 + Math.floor(rand() * 5);
  let w = '';
  for (let i = 0; i < n; i++) w += pick(letters) + pick(marks);
  return w;
};
const digits = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);

// Same profile as the juz' 1 measurement: 148 ayat, 2,522 words, longest 74.
const AYAH_COUNT = 148;
const WORD_COUNT = 2522;
const lengths = Array.from({ length: AYAH_COUNT }, () => 4 + Math.floor(rand() * 26));
lengths[90] = 74;
let total = lengths.reduce((a, b) => a + b, 0);
for (let i = 0; total !== WORD_COUNT; i = (i + 1) % AYAH_COUNT) {
  if (i === 90) continue;
  const step = total < WORD_COUNT ? 1 : -1;
  if (lengths[i] + step < 3) continue;
  lengths[i] += step;
  total += step;
}
const ayat = lengths.map((len, i) => ({
  k: `0:${i + 1}`,
  p: 1 + Math.floor(i / 7),
  w: Array.from({ length: len }, word),
  e: digits(i + 1),
}));
const out = {
  source: 'SYNTHETIC (scripts/spike/ensure-fixture.mjs) - not Quran text',
  fetchedAt: '',
  juz: 0,
  ayahCount: AYAH_COUNT,
  wordCount: WORD_COUNT,
  ayat,
};
writeFileSync(target, JSON.stringify(out) + '\n');
console.log(`spike fixture: wrote synthetic stand-in (${AYAH_COUNT} ayat, ${WORD_COUNT} words)`);

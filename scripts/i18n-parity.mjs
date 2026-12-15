#!/usr/bin/env node
// Checks that every language in messages/ has the same namespaces and the same keys,
// that no value is empty, and that {{placeholders}} match across languages.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../messages/', import.meta.url).pathname;
const langs = readdirSync(root)
  .filter((d) => !d.startsWith('.'))
  .sort();
const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [[`${prefix}${k}`, v]],
  );
const placeholders = (s) =>
  [...String(s).matchAll(/\{\{\s*(\w+)\s*\}\}/g)]
    .map((m) => m[1])
    .sort()
    .join(',');

const data = {};
for (const lang of langs) {
  data[lang] = {};
  for (const file of readdirSync(join(root, lang)).filter((f) => f.endsWith('.json'))) {
    data[lang][file] = new Map(flatten(JSON.parse(readFileSync(join(root, lang, file), 'utf8'))));
  }
}
const errors = [];
const [ref, ...others] = langs;
const nsAll = new Set(langs.flatMap((l) => Object.keys(data[l])));
for (const ns of nsAll) {
  for (const lang of langs) if (!data[lang][ns]) errors.push(`${lang}: missing namespace ${ns}`);
  const keys = new Set(langs.flatMap((l) => [...(data[l][ns]?.keys() ?? [])]));
  for (const key of keys) {
    for (const lang of langs) {
      const v = data[lang][ns]?.get(key);
      if (v === undefined) errors.push(`${lang}/${ns}: missing key ${key}`);
      else if (typeof v !== 'string' || v.trim() === '')
        errors.push(`${lang}/${ns}: empty or non-string ${key}`);
    }
    const refPh = placeholders(data[ref][ns]?.get(key) ?? '');
    for (const lang of others) {
      const v = data[lang][ns]?.get(key);
      if (v !== undefined && placeholders(v) !== refPh)
        errors.push(
          `${lang}/${ns}: placeholders of ${key} differ from ${ref} (${placeholders(v)} vs ${refPh})`,
        );
    }
  }
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`i18n parity OK: ${langs.join(', ')} · ${nsAll.size} namespaces`);

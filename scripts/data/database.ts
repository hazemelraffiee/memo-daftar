import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'opentype.js';
import type { Database } from 'sql.js';
import { buildRows } from './rows';
import { hash, synthetic, headings } from './synthetic';
import { inspect, mapGroups } from './curated';
import { evaluate, similar, skeleton } from './similarity';

const schema = readFileSync('scripts/data/schema.sql', 'utf8').replace(/\r\n/g, '\n');
const threshold = 0.6;
export function checkCoverage(texts: Iterable<string>) {
  const bytes = readFileSync('assets/fonts/kfgqpc/UthmanicHafs_V22.ttf');
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest, 'aa68bffce289b4c0ebac68e90502eb69e42356abcd1603cb2b8e99c2c723f145');
  const font = parse(Uint8Array.from(bytes).buffer);
  const seen = new Set<string>();
  for (const text of texts) for (const char of text) seen.add(char);
  for (const char of seen)
    assert(font.charToGlyphIndex(char) > 0, 'missing glyph U+' + char.codePointAt(0)!.toString(16));
  return digest;
}

export function expected() {
  const input = synthetic();
  const { surahs, ayahs, words } = buildRows(input);
  const notes = headings(ayahs);
  const candidate = inspect(notes);
  assert.deepEqual(candidate.stats, { headings: 2102, entries: 4307, groups: 1349, ranges: 0, ids: 2102 });
  const groups = mapGroups(candidate, ayahs);
  const sequences = ayahs.map((a) => words.slice(a.first_word - 1, a.last_word).map((w) => skeleton(w.text)));
  const pairs = similar(sequences, 0.5);
  const provenance = {
    schema_version: '1',
    schema_sha256: hash(schema),
    source: 'synthetic-v1',
    built_at: '2026-12-15T00:00:00Z',
    font_sha256: checkCoverage(ayahs.map((a) => a.aya_text)),
    similarity_threshold: String(threshold),
    sqlite_tool: 'sql.js-1.13.0',
    ...Object.fromEntries(
      Object.entries({ ...input, notes }).map(([k, v]) => [k + '_sha256', hash(JSON.stringify(v))]),
    ),
  };
  const meta = {
    ...provenance,
    data_version: 'synthetic-v1-' + hash(JSON.stringify(provenance)).slice(0, 8),
  };
  return {
    evaluation: evaluate(groups, pairs),
    tables: {
      meta: Object.entries(meta)
        .map(([key, value]) => ({ key, value }))
        .sort((a, b) => (a.key < b.key ? -1 : 1)),
      surah: surahs,
      ayah: ayahs,
      word: words,
      mutashabih_group: groups.map(({ id, note }) => ({ id, note })),
      mutashabih_group_ayah: groups.flatMap(({ id, ids }) => ids.map((ayah) => ({ group_id: id, ayah }))),
      similar_pair: pairs.filter((p) => p.score >= threshold),
    },
  };
}

type Tables = ReturnType<typeof expected>['tables'];
const order: Record<keyof Tables, string> = {
  meta: 'key',
  surah: 'number',
  ayah: 'gid',
  word: 'gid',
  mutashabih_group: 'id',
  mutashabih_group_ayah: 'group_id,ayah',
  similar_pair: 'a,b',
};

export function populate(db: Database, tables: Tables) {
  db.run('PRAGMA page_size=4096; PRAGMA foreign_keys=ON; BEGIN;' + schema);
  for (const [table, rows] of Object.entries(tables)) {
    if (!rows.length) continue;
    const columns = Object.keys(rows[0]!);
    const stmt = db.prepare(
      `INSERT INTO ${table} (${columns.join()}) VALUES (${columns.map(() => '?').join()})`,
    );
    try {
      for (const row of rows) stmt.run(Object.values(row));
    } finally {
      stmt.free();
    }
  }
  db.run('COMMIT');
}

export function verify(db: Database, tables: Tables, mode: 'quran' | 'mutashabih') {
  assert.deepEqual(db.exec('PRAGMA integrity_check')[0]?.values, [['ok']]);
  assert.equal(db.exec('PRAGMA foreign_key_check').length, 0, 'broken references');
  const names: (keyof Tables)[] =
    mode === 'quran'
      ? ['meta', 'surah', 'ayah', 'word']
      : ['meta', 'ayah', 'mutashabih_group', 'mutashabih_group_ayah', 'similar_pair'];
  for (const name of names) {
    // Read raw bytes so a NUL or malformed UTF-8 cannot hide behind driver decoding.
    const fields = Object.entries(tables[name][0] ?? {}).map(([key, value]) =>
      typeof value === 'string' ? `CAST(${key} AS BLOB)` : key,
    );
    const stmt = db.prepare(`SELECT ${fields.join() || '*'} FROM ${name} ORDER BY ${order[name]}`);
    let index = 0;
    try {
      for (const row of tables[name]) {
        assert(stmt.step(), name + ' missing row');
        index++;
        const values = Object.values(row).map((value) =>
          typeof value === 'string' ? Uint8Array.from(Buffer.from(value)) : value,
        );
        assert.deepEqual(stmt.get(), values, name + ' mismatch at row ' + index);
      }
      assert(!stmt.step(), name + ' unexpected row');
    } finally {
      stmt.free();
    }
  }
}

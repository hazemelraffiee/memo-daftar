import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { verifyDigest } from './digest';
import frozen from './synthetic.json';
import initSqlJs from 'sql.js';
import { expected, populate, verify } from './database';

async function main() {
  const command = process.argv[2];
  const path = 'artifacts/synthetic/quran.db';
  const SQL = await initSqlJs();
  const { tables, evaluation } = expected();
  function build() {
    const db = new SQL.Database();
    try {
      populate(db, tables);
      return db.export();
    } finally {
      db.close();
    }
  }
  if (command === 'build') {
    mkdirSync('artifacts/synthetic', { recursive: true });
    writeFileSync(path + '.tmp', build());
    renameSync(path + '.tmp', path);
  } else if (command === 'quran' || command === 'mutashabih') {
    const bytes = readFileSync(path);
    console.log('Synthetic SHA-256', verifyDigest(bytes));
    assert.equal(tables.meta.find((m) => m.key === 'data_version')?.value, frozen.version);
    if (command === 'quran') assert(bytes.equals(build()), 'Rebuild differs');
    const db = new SQL.Database(bytes);
    try {
      verify(db, tables, command);
    } finally {
      db.close();
    }
    if (command === 'mutashabih') console.table(evaluation);
  } else throw new Error('Expected build, quran or mutashabih');
  console.log(
    'Synthetic only:',
    command,
    path,
    Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length])),
  );
}
void main();

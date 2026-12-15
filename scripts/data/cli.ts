import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import initSqlJs from 'sql.js';
import { expected, populate, verify } from './database';

async function main() {
  const command = process.argv[2];
  const path = 'artifacts/synthetic/quran.db';
  const SQL = await initSqlJs();
  const { tables, evaluation } = expected();
  if (command === 'build') {
    mkdirSync('artifacts/synthetic', { recursive: true });
    const db = new SQL.Database();
    try {
      populate(db, tables);
      writeFileSync(path + '.tmp', db.export());
    } finally {
      db.close();
    }
    renameSync(path + '.tmp', path);
  } else if (command === 'quran' || command === 'mutashabih') {
    const db = new SQL.Database(readFileSync(path));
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

// Exercise the verifiers against edits in memory. Never touch the on-disk database.
import { strict as assert } from 'node:assert';
import { verifyDigest } from './digest';
import initSqlJs from 'sql.js';
import { checkCoverage, expected, populate, verify } from './database';

async function main() {
  assert.throws(() => checkCoverage(['😀']), /missing glyph/);
  const SQL = await initSqlJs();
  const db = new SQL.Database();
  try {
    const { tables } = expected();
    populate(db, tables);
    const bytes = db.export();
    verifyDigest(bytes);
    bytes[60] = 1; // Change only SQLite user_version, leaving rows intact.
    assert.throws(() => verifyDigest(bytes), /SHA-256 mismatch/);
    for (const [mode, sql] of [
      ['quran', 'UPDATE ayah SET aya_text=aya_text||char(0) WHERE gid=1'],
      ['quran', "UPDATE ayah SET end_text='' WHERE gid=1"],
      ['quran', 'UPDATE word SET end_byte=end_byte+1 WHERE gid=1'],
      ['mutashabih', 'DELETE FROM mutashabih_group_ayah WHERE group_id=1'],
      ['mutashabih', "UPDATE mutashabih_group SET note='' WHERE id=1"],
      ['mutashabih', 'UPDATE similar_pair SET score=0 WHERE a=1'],
    ] as const) {
      db.run('SAVEPOINT damage');
      db.run(sql);
      assert.throws(() => verify(db, tables, mode), /mismatch|missing row/);
      db.run('ROLLBACK TO damage; RELEASE damage');
    }
    console.log('Missing glyph, bad digest and six corruptions rejected');
  } finally {
    db.close();
  }
}
void main();

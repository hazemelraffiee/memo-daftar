import { openDatabaseSync } from 'expo-sqlite';
import { analysis } from '../analysis';
import { rounds } from '../rounds';
import { roundSource } from '../roundSource';
import { profile } from '../schema';
import { initializeUserDb } from '../user';

jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

test('synthetic query-only ranges, diff and persisted history through edits and deletion', () => {
  const source = openDatabaseSync(':memory:'),
    client = openDatabaseSync(':memory:');
  try {
    source.execSync(`CREATE TABLE meta(key,value);
 INSERT INTO meta VALUES ('data_version','synthetic');
 CREATE TABLE ayah(gid INTEGER PRIMARY KEY,surah,number,page,juz,hizb,quarter,first_word,last_word,aya_text);
 INSERT INTO ayah VALUES (1,1,1,1,1,1,1,1,2,'a b  🟢#'),(2,2,1,1,1,1,1,3,4,'a b  é#'),(3,2,2,2,1,1,2,5,5,'C#');
 CREATE TABLE word(gid INTEGER PRIMARY KEY,ayah,position,start_byte,end_byte,text);
 INSERT INTO word VALUES (1,1,1,0,3,'a b'),(2,1,2,5,9,'🟢'),(3,2,1,0,3,'a b'),(4,2,2,5,8,'é'),(5,3,1,0,1,'C');
 PRAGMA query_only=ON`);
    const db = initializeUserDb(client);
    for (const id of ['a', 'b'])
      db.insert(profile).values({ id, name: id, createdAt: 0, color: 'blue' }).run();
    const store = rounds(roundSource(source), db);
    const read = analysis(source, db);
    expect(read.index.shortcut('page', 1)).toMatchObject({ startAyah: 1, endAyah: 2, wordCount: 4 });
    expect(read.diff(1, 2)).toEqual({ a: [1], b: [1], common: 1 });
    const first = store.start('a', 2, 2, 0);
    const { passageId } = first.state.round;
    first.dispatch({ kind: 'previous' }, 1);
    first.dispatch({ kind: 'tap', word: 2 }, 2);
    first.dispatch({ kind: 'tap', word: 4 }, 3);
    first.dispatch({ kind: 'toggle', type: 'skipped' }, 4);
    first.dispatch({ kind: 'tap', word: 3 }, 5);
    first.dispatch({ kind: 'toggle', type: 'forgot' }, 6);
    first.dispatch({ kind: 'finish' }, 7);
    expect(first.state.marks[0]!.textSnapshot.map((s) => Buffer.from(s))).toEqual([
      Buffer.from('🟢'),
      Buffer.from('a b  e\u0301'),
    ]);
    const other = store.start('b', 1, 2, 8);
    other.dispatch({ kind: 'finish' }, 9);
    const overlap = store.start('a', 1, 1, 10);
    overlap.dispatch({ kind: 'finish' }, 11);
    const second = store.start('a', 2, 2, 12);
    expect(read.history('b', passageId)).toEqual([]);
    expect(read.history('a', passageId)).toMatchObject([
      { total: 2, activeMs: 7, byType: { forgot: 1, skipped: 1 } },
    ]);
    expect(read.weakness('a', 1, 2)).toEqual(
      new Map([
        [2, 2 ** (-1 / 3)],
        [3, 1],
        [4, 1],
      ]),
    );
    second.dispatch({ kind: 'finish' }, 14);
    expect(read.recent('a', 1)).toMatchObject([{ id: passageId }]);
    expect(read.compare('a', passageId, second.state.round.id)).toMatchObject({
      current: { total: 0 },
      delta: { total: -2, activeMs: -5 },
    });
    expect(read.weakness('a', 2, 3)).toEqual(
      new Map([
        [3, 2 ** (-1 / 3)],
        [4, 2 ** (-1 / 3)],
      ]),
    );
    first.dispatch({ kind: 'edit' }, 15);
    first.dispatch({ kind: 'undo' }, 16);
    expect(read.history('a', passageId).map((p) => p.total)).toEqual([1, 0]);
    store.delete(first.state.round.id);
    expect(read.weakness('a', 1, 3).size).toBe(0);
    expect(read.compare('a', passageId, second.state.round.id)?.delta).toBeNull();
    store.delete(second.state.round.id);
    expect(read.recent('a')).toMatchObject([{ id: overlap.state.round.passageId }]);
  } finally {
    source.closeSync();
    client.closeSync();
  }
});

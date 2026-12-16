import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { parseBackup, serializeBackup } from '../../domain/backup';
import { newId } from '../id';
import { rounds } from '../rounds';
import { roundSource } from '../roundSource';
import { history, mark, passage, profile, round, session, setting } from '../schema';
import { initializeUserDb, type UserDb } from '../user';

jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

// Artificial byte offsets, including a space inside one word and two touching words.
function synthetic(version: string) {
  const client = openDatabaseSync(':memory:');
  client.execSync(`CREATE TABLE meta(key TEXT,value TEXT);
    CREATE TABLE ayah(gid INTEGER PRIMARY KEY, first_word INTEGER,last_word INTEGER,aya_text TEXT);
    CREATE TABLE word(gid INTEGER PRIMARY KEY,ayah INTEGER,start_byte INTEGER,end_byte INTEGER);
    INSERT INTO ayah VALUES (1,1,2,'<AB  🟢#'),(2,3,4,'!é x   Z#'),(3,5,6,'/QR#');
    INSERT INTO word VALUES (1,1,1,3),(2,1,5,9),(3,2,1,6),(4,2,9,10),(5,3,1,2),(6,3,2,3);`);
  client.runSync("INSERT INTO meta VALUES ('data_version',?)", version);
  client.execSync('PRAGMA query_only=ON');
  return client;
}
let dir: string, client: SQLiteDatabase, data: SQLiteDatabase, db: UserDb, store: ReturnType<typeof rounds>;
function reopen() {
  client = openDatabaseSync(join(dir, 'user.db'));
  db = initializeUserDb(client);
  store = rounds(roundSource(data), db);
}
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'round-'));
  data = synthetic('synthetic-a');
  reopen();
  for (const id of ['a', 'b']) db.insert(profile).values({ id, name: id, createdAt: 0, color: 'blue' }).run();
});
afterEach(() => {
  client.closeSync();
  data.closeSync();
  rmSync(dir, { recursive: true, force: true });
});

it('recovers committed selections, history, links and elapsed time after process loss and a data update', () => {
  let h = store.start('a', 2, 2, 10);
  expect(() => h.dispatch({ kind: 'tap', word: 2 }, 11)).toThrow(/outside/);
  h.dispatch({ kind: 'previous' }, 12);
  h.dispatch({ kind: 'next' }, 13);
  h.dispatch({ kind: 'tap', word: 5 }, 14);
  h.dispatch({ kind: 'tap', word: 2 }, 15);
  const saved = h.state;
  client.closeSync();
  reopen();
  h = store.active('a')!;
  expect(h.state).toEqual({ ...saved, runningSince: null });
  h.dispatch({ kind: 'foreground' }, 500);
  h.dispatch({ kind: 'toggle', type: 'mutashabih' }, 510);
  const id = h.state.marks[0]!.id;
  expect(() => h.dispatch({ kind: 'link', id, ayah: 6237 }, 511)).toThrow(/ayah/);
  h.dispatch({ kind: 'link', id, ayah: 6236 }, 512);
  const original = h.state.marks[0]!;
  expect(original).toMatchObject({
    startWord: 2,
    endWord: 5,
    wordCount: 4,
    linkedAyah: 6236,
    textSnapshot: ['🟢', 'e\u0301 x   Z', 'Q'],
    quranDataVersion: 'synthetic-a',
  });
  h.dispatch({ kind: 'undo' }, 513);
  expect(h.state.marks).toEqual([]);
  client.closeSync();
  data.closeSync();
  data = synthetic('synthetic-b');
  reopen();
  h = store.active('a')!;
  h.dispatch({ kind: 'foreground' }, 900);
  h.dispatch({ kind: 'redo' }, 901);
  expect(h.state.marks).toEqual([original]);
  h.dispatch({ kind: 'finish' }, 902);
  expect(store.active('a')).toBeUndefined();
  h = store.load(saved.round.id)!;
  expect(h.state.round).toMatchObject({
    activeMs: 20,
    status: 'done',
    endedAt: 902,
    quranDataVersion: 'synthetic-a',
  });
  h.dispatch({ kind: 'edit' }, 1000);
  h.dispatch({ kind: 'tap', word: 3 }, 1001);
  h.dispatch({ kind: 'toggle', type: 'vowel' }, 1002);
  h.dispatch({ kind: 'review' }, 1003);
  const loaded = store.load(saved.round.id)!.state;
  expect(loaded.marks[0]).toEqual(original);
  expect(loaded.marks[1]).toMatchObject({ textSnapshot: ['e\u0301 x'], quranDataVersion: 'synthetic-b' });
  expect(loaded.round).toEqual(h.state.round);
  expect(loaded.round.activeMs).toBe(20);
});

it('replays each committed operation from disk including a new branch and toggle deletion', () => {
  let h = store.start('a', 1, 3, 0);
  const ops = [
    { kind: 'tap', word: 1 },
    { kind: 'toggle', type: 'forgot' },
    { kind: 'tap', word: 1 },
    { kind: 'toggle', type: 'skipped' },
    { kind: 'tap', word: 1 },
    { kind: 'toggle', type: 'forgot' },
    { kind: 'undo' },
    { kind: 'redo' },
    { kind: 'undo' },
    { kind: 'tap', word: 4 },
    { kind: 'toggle', type: 'tajweed' },
    { kind: 'redo' },
    { kind: 'background' },
    { kind: 'foreground' },
    { kind: 'tick' },
    { kind: 'finish' },
    { kind: 'edit' },
    { kind: 'undo' },
    { kind: 'review' },
    { kind: 'resume' },
    { kind: 'redo' },
  ] as const;
  for (const [i, op] of ops.entries()) {
    const expected = h.dispatch(op, i + 1);
    client.closeSync();
    reopen();
    h = store.load(expected.round.id)!;
    expect(h.state).toEqual({ ...expected, runningSince: null });
  }
  expect(h.state.marks.map((m) => m.type)).toEqual(['forgot', 'skipped', 'tajweed']);
  const id = h.state.marks[1]!.id;
  h.dispatch({ kind: 'remove', id }, 100);
  expect(store.active('a')!.dispatch({ kind: 'undo' }, 101).marks[1]?.id).toBe(id);
});

it('reuses passages, checks slots on start and resume, and cascades only the deleted round', () => {
  const first = store.start('a', 1, 2, 10);
  expect(() => store.start('a', 2, 3, 15)).toThrow(/active/);
  const other = store.start('b', 1, 2, 15);
  first.dispatch({ kind: 'finish' }, 20);
  const second = store.start('a', 1, 2, 30);
  expect(second.state.round.passageId).toBe(first.state.round.passageId);
  expect(() => first.dispatch({ kind: 'resume' }, 31)).toThrow(/active/);
  expect(first.state.round.status).toBe('done');
  second.dispatch({ kind: 'tap', word: 1 }, 32);
  second.dispatch({ kind: 'toggle', type: 'forgot' }, 33);
  store.delete(second.state.round.id);
  expect(db.select().from(history).all()).toEqual([]);
  expect(db.select().from(mark).all()).toEqual([]);
  expect(db.select().from(session).all()).toHaveLength(1);
  expect(store.load(second.state.round.id)).toBeUndefined();
  expect(
    db
      .select()
      .from(passage)
      .all()
      .find((p) => p.profileId === 'a')?.lastRoundAt,
  ).toBe(10);
  first.dispatch({ kind: 'resume' }, 40);
  expect(store.active('b')?.state.round).toEqual(other.state.round);
  expect(store.active('a')?.state.round.id).toBe(first.state.round.id);
});

it('rolls back late write failures including the redo branch and rejects stale handles', () => {
  expect(() => store.start('a', 1, 4, 0)).toThrow(/Missing/);
  expect(db.select().from(passage).all()).toEqual([]);
  const h = store.start('a', 1, 2, 1);
  h.dispatch({ kind: 'tap', word: 1 }, 2);
  h.dispatch({ kind: 'toggle', type: 'forgot' }, 3);
  h.dispatch({ kind: 'undo' }, 4);
  h.dispatch({ kind: 'tap', word: 3 }, 5);
  const stale = store.active('a')!;
  const before = h.state;
  client.execSync("CREATE TRIGGER fail BEFORE INSERT ON mark BEGIN SELECT RAISE(ABORT,'disk error'); END");
  expect(() => h.dispatch({ kind: 'toggle', type: 'skipped' }, 6)).toThrow(/disk error/);
  expect(h.state).toBe(before);
  expect(store.active('a')!.state).toEqual(stale.state);
  client.execSync('DROP TRIGGER fail');
  h.dispatch({ kind: 'toggle', type: 'skipped' }, 7);
  expect(() => stale.dispatch({ kind: 'redo' }, 8)).toThrow(/Stale/);
  expect(store.active('a')!.state).toEqual({ ...h.state, runningSince: null });
});

it('rejects incomplete source slices before committing and can undo without that source', () => {
  const h = store.start('a', 1, 3, 1);
  h.dispatch({ kind: 'tap', word: 2 }, 2);
  h.dispatch({ kind: 'toggle', type: 'forgot' }, 3);
  h.dispatch({ kind: 'tap', word: 1 }, 4);
  h.dispatch({ kind: 'tap', word: 6 }, 5);
  data.execSync('PRAGMA query_only=OFF; DELETE FROM word WHERE gid=3; PRAGMA query_only=ON');
  const before = h.state;
  expect(() => h.dispatch({ kind: 'toggle', type: 'vowel' }, 6)).toThrow(/snapshot/);
  expect(h.state).toBe(before);
  expect(store.active('a')!.state).toEqual({ ...before, runningSince: null });
  h.dispatch({ kind: 'undo' }, 7);
  expect(h.dispatch({ kind: 'redo' }, 8).marks).toEqual(before.marks);
});

it('round trips Drizzle rows through a fresh schema without local recovery or direction state', () => {
  db.delete(profile).run();
  const id = newId();
  db.insert(profile).values({ id, name: 'Test', color: 'blue', createdAt: 0 }).run();
  db.insert(setting)
    .values([
      { key: 'language', value: 'ar' },
      { key: 'rtl_reload_guard', value: '1' },
      { key: 'theme', value: 'dark' },
    ])
    .run();
  const h = store.start(id, 1, 2, 1);
  h.dispatch({ kind: 'tap', word: 1 }, 2);
  h.dispatch({ kind: 'tap', word: 4 }, 3);
  h.dispatch({ kind: 'toggle', type: 'forgot' }, 4);
  h.dispatch({ kind: 'tap', word: 3 }, 5);
  function exportRows(source: UserDb) {
    return serializeBackup({
      appVersion: '0.1.0',
      quranDataVersion: 'synthetic-a',
      exportedAt: 6,
      profiles: source.select().from(profile).all(),
      passages: source.select().from(passage).all(),
      rounds: source.select().from(round).all(),
      marks: source.select().from(mark).all(),
      settings: Object.fromEntries(
        source
          .select()
          .from(setting)
          .all()
          .map((row) => [row.key, row.value]),
      ),
    });
  }
  const first = exportRows(db);
  const rows = parseBackup(first);
  expect(rows.settings).toEqual({ theme: 'dark' });
  const target = openDatabaseSync(':memory:');
  try {
    const fresh = initializeUserDb(target);
    fresh.insert(profile).values(rows.profiles).run();
    fresh.insert(passage).values(rows.passages).run();
    fresh.insert(round).values(rows.rounds).run();
    fresh.insert(mark).values(rows.marks).run();
    fresh
      .insert(setting)
      .values(Object.entries(rows.settings).map(([key, value]) => ({ key, value })))
      .run();
    expect(exportRows(fresh)).toBe(first);
    expect(rounds(roundSource(data), fresh).active(id)?.state).toMatchObject({
      round: h.state.round,
      marks: h.state.marks,
      selection: null,
      history: [],
      runningSince: null,
    });
  } finally {
    target.closeSync();
  }
});

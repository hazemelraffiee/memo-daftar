import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import migrations from '../../../drizzle/migrations.json';
import { mark, passage, profile, round, setting } from '../schema';
import { initializeUserDb, type UserDb } from '../user';

it('ships the exact journal and SQL generated for user.db', () => {
  expect(migrations).toEqual(readMigrationFiles({ migrationsFolder: 'drizzle' }));
});

it.each(['fresh', 'P0'])('migrates a %s file and reopens without replay or data loss', (origin) => {
  const dir = mkdtempSync(join(tmpdir(), 'daftar-'));
  const path = join(dir, 'user.db');
  const settings = [
    { key: 'language', value: 'ar' },
    { key: 'theme', value: 'dark' },
    { key: 'rtl_reload_guard', value: '1' },
    { key: 'unknown', value: '  test  ' },
  ];
  let client = openDatabaseSync(path);
  try {
    if (origin === 'P0') {
      client.execSync(
        'PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS setting (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);',
      );
      for (const { key, value } of settings) client.runSync('INSERT INTO setting VALUES (?,?)', key, value);
    }
    const first = initializeUserDb(client);
    expect(first.select().from(setting).all()).toEqual(origin === 'P0' ? settings : []);
    if (origin === 'fresh') first.insert(setting).values(settings).run();
    seed(first);
    client.closeSync();
    client = openDatabaseSync(path);
    const second = initializeUserDb(client);
    expect(client.getFirstSync('PRAGMA journal_mode')).toEqual({ journal_mode: 'wal' });
    expect(client.getFirstSync('PRAGMA foreign_keys')).toEqual({ foreign_keys: 1 });
    expect(client.getFirstSync('PRAGMA foreign_key_check')).toBeNull();
    expect(client.getFirstSync('PRAGMA integrity_check')).toEqual({ integrity_check: 'ok' });
    expect(client.getFirstSync('SELECT count(*) AS n FROM __drizzle_migrations')).toEqual({
      n: migrations.length,
    });
    expect(second.select().from(setting).all()).toEqual(settings);
    expect(second.select().from(mark).get()).toEqual(sample);
  } finally {
    client.closeSync();
    rmSync(dir, { recursive: true, force: true });
  }
});

const active = {
  id: 'r',
  profileId: 'a',
  passageId: 'p',
  status: 'active',
  startedAt: 1,
  revealedStartAyah: 1,
  revealedEndAyah: 2,
  quranDataVersion: 'synthetic-1',
} as const;
const sample = {
  id: 'm',
  roundId: 'r',
  type: 'forgot' as const,
  startWord: 1,
  endWord: 2,
  wordCount: 2,
  textSnapshot: [' A ', 'B'],
  quranDataVersion: 'synthetic-2',
  linkedAyah: null,
  createdAt: 2,
};

function seed(db: UserDb) {
  for (const id of ['a', 'b']) db.insert(profile).values({ id, name: id, color: 'blue', createdAt: 1 }).run();
  for (const [id, profileId, startAyah] of [
    ['p', 'a', 1],
    ['q', 'a', 2],
    ['s', 'b', 1],
  ] as const)
    db.insert(passage).values({ id, profileId, startAyah, endAyah: 2, createdAt: 1 }).run();
  db.insert(round).values(active).run();
  db.insert(mark).values(sample).run();
}

describe('user constraints', () => {
  let client: SQLiteDatabase;
  let db: UserDb;
  beforeEach(() => {
    client = openDatabaseSync(':memory:');
    db = initializeUserDb(client);
    seed(db);
  });
  afterEach(() => client.closeSync());

  it('reserves an active slot per profile across passages, including on resume', () => {
    const next = { ...active, id: 'next', passageId: 'q' };
    expect(() => db.insert(round).values(next).run()).toThrow(/UNIQUE/);
    db.insert(round)
      .values({ ...active, id: 'other', profileId: 'b', passageId: 's' })
      .run();
    db.update(round).set({ status: 'done' }).where(eq(round.id, 'r')).run();
    db.insert(round).values(next).run();
    expect(() => db.update(round).set({ status: 'active' }).where(eq(round.id, 'r')).run()).toThrow(/UNIQUE/);
    db.update(round).set({ status: 'done' }).run();
    expect(db.select().from(round).all()).toHaveLength(3);
  });

  it.each(['profile', 'passage', 'round'])('cascades from %s only through its descendants', (table) => {
    client.execSync(`DELETE FROM ${table} WHERE id IN ('a','p','r')`);
    expect(db.select().from(mark).all()).toHaveLength(0);
    expect(db.select().from(round).all()).toHaveLength(0);
    expect(db.select().from(passage).all()).toHaveLength({ profile: 1, passage: 2, round: 3 }[table]!);
    expect(db.select().from(profile).all()).toHaveLength(table === 'profile' ? 1 : 2);
  });

  it('enforces ownership, status, range and span integrity', () => {
    expect(() => client.execSync("UPDATE round SET profile_id='b'")).toThrow(/FOREIGN KEY/);
    expect(() => client.execSync("UPDATE round SET status='paused'")).toThrow(/CHECK/);
    expect(() => client.execSync("UPDATE passage SET start_ayah=3 WHERE id='p'")).toThrow(/CHECK/);
    expect(() => client.execSync("UPDATE passage SET start_ayah=1 WHERE id='q'")).toThrow(/UNIQUE/);
    expect(() => client.execSync('UPDATE round SET revealed_end_ayah=0')).toThrow(/CHECK/);
    expect(() => client.execSync('UPDATE mark SET word_count=3')).toThrow(/CHECK/);
    expect(() => client.execSync('UPDATE mark SET start_word=3,word_count=0')).toThrow(/CHECK/);
    expect(() => client.execSync("UPDATE mark SET type='invalid'")).toThrow(/CHECK/);
    expect(() => client.execSync('UPDATE mark SET linked_ayah=2')).toThrow(/CHECK/);
    expect(() => client.execSync("UPDATE mark SET text_snapshot='{}'")).toThrow(/CHECK/);
    expect(() =>
      db
        .insert(mark)
        .values({ ...sample, id: 'copy' })
        .run(),
    ).toThrow(/UNIQUE/);
    db.insert(mark)
      .values({ ...sample, id: 'link', type: 'mutashabih', linkedAyah: 2 })
      .run();
  });
});

it('rolls back earlier DDL and leaves settings intact on a conflicting table', () => {
  const client = openDatabaseSync(':memory:');
  try {
    client.execSync(
      "CREATE TABLE setting (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL); INSERT INTO setting VALUES ('theme','dark'); CREATE TABLE round (unexpected TEXT);",
    );
    expect(() => initializeUserDb(client)).toThrow(/CREATE TABLE .*round/);
    expect(client.getFirstSync("SELECT value FROM setting WHERE key='theme'")).toEqual({ value: 'dark' });
    expect(client.getFirstSync("SELECT name FROM sqlite_master WHERE name='mark'")).toBeNull();
    expect(client.getFirstSync('SELECT * FROM __drizzle_migrations')).toBeNull();
    client.execSync('DROP TABLE round');
    expect(initializeUserDb(client).select().from(setting).get()?.value).toBe('dark');
  } finally {
    client.closeSync();
  }
});

it('upgrades the first Drizzle schema with existing active rounds and marks', () => {
  const client = openDatabaseSync(':memory:');
  try {
    const first = migrations[0]!;
    for (const statement of first.sql) client.execSync(statement);
    client.execSync(
      'CREATE TABLE __drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at numeric)',
    );
    client.runSync(
      'INSERT INTO __drizzle_migrations(hash,created_at) VALUES (?,?)',
      first.hash,
      first.folderMillis,
    );
    client.execSync(
      "INSERT INTO profile VALUES ('a','A','blue',1,NULL); INSERT INTO passage VALUES ('p','a',1,2,1,1); INSERT INTO round VALUES ('r','a','p','active',1,NULL,0,1,2,'synthetic-1')",
    );
    client.runSync(
      "INSERT INTO mark VALUES ('m','r','forgot',1,2,2,?,'synthetic-2',NULL,2)",
      JSON.stringify(sample.textSnapshot),
    );
    const db = initializeUserDb(client);
    expect(db.select().from(mark).get()).toEqual(sample);
    expect(db.select().from(round).get()).toMatchObject(active);
    expect(client.getAllSync('SELECT * FROM round_session')).toEqual([]);
    expect(client.getAllSync('SELECT * FROM round_change')).toEqual([]);
  } finally {
    client.closeSync();
  }
});

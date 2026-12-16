import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import { getSetting, setSetting } from '@/settings/store';
import { profileColors, profiles } from '../profiles';
import { passage, round } from '../schema';
import { initializeUserDb, type UserDb } from '../user';

jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

let dir: string, client: SQLiteDatabase, db: UserDb, store: ReturnType<typeof profiles>;
function open() {
  client = openDatabaseSync(join(dir, 'user.db'));
  db = initializeUserDb(client);
  store = profiles(db);
}
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'profiles-'));
  open();
});
afterEach(() => {
  client.closeSync();
  rmSync(dir, { recursive: true, force: true });
});

it('keeps preferences, edits, selection and archived profiles across reopen', () => {
  setSetting('theme', 'dark', db);
  setSetting('onboarding_name', 'A', db);
  expect(store.read().current).toBeUndefined();
  const a = store.add('  A  ', store.read().nextColor, 'ar').current!;
  expect(a.name).toBe('A');
  const b = store.add('B', store.read().nextColor).current!;
  expect(b.color).not.toBe(a.color);
  store.edit(a.id, 'ألف', profileColors.clay);
  store.select(a.id);
  store.archive(b);
  client.closeSync();
  open();
  expect(store.read().current).toEqual({ ...a, name: 'ألف', color: profileColors.clay });
  expect(store.read().archived[0]?.id).toBe(b.id);
  expect(getSetting('current_profile_id', db)).toBe(a.id);
  expect(getSetting('theme', db)).toBe('dark');
  expect(getSetting('language', db)).toBe('ar');
  expect(getSetting('onboarding_name', db)).toBeNull();
  expect(() => store.select(b.id)).toThrow('Inactive');
  expect(store.restore(b.id).active).toHaveLength(2);
  expect(store.archive(store.read().current!).current).toEqual(b);
  expect(getSetting('current_profile_id', db)).toBe(b.id);
});

it('rejects invalid input, stale confirmations and removing the last active profile', () => {
  expect(() => store.add('   ', profileColors.blue)).toThrow('Invalid');
  const a = store.add('A', profileColors.blue).current!;
  expect(() => store.edit(a.id, 'B', 'bad')).toThrow('Invalid');
  expect(() => store.archive(a)).toThrow('Last');
  expect(() => store.delete(a)).toThrow('Last');
  const b = store.add('B', profileColors.plum).current!;
  store.edit(b.id, 'C', b.color);
  expect(() => store.delete(b)).toThrow('changed');
  expect(store.delete(store.read().current!).current).toEqual(a);
  setSetting('current_profile_id', 'missing', db);
  expect(store.read().current).toEqual(a);
});

it('counts active and finished rounds, preserves them in the archive and deletes only confirmed history', () => {
  const a = store.add('A', profileColors.blue).current!;
  const b = store.add('B', profileColors.plum).current!;
  for (const p of [a, b]) {
    db.insert(passage).values({ id: p.id, profileId: p.id, createdAt: 0, startAyah: 1, endAyah: 1 }).run();
    for (const status of ['done', 'active'] as const) {
      db.insert(round)
        .values({
          id: p.id + status,
          profileId: p.id,
          passageId: p.id,
          status,
          startedAt: 1,
          endedAt: status === 'done' ? 2 : null,
          revealedStartAyah: 1,
          revealedEndAyah: 1,
          quranDataVersion: 'test',
        })
        .run();
    }
  }
  expect(() => store.delete(b)).toThrow('changed');
  const archived = store.archive(store.read().current!).archived[0]!;
  expect(archived.rounds).toBe(2);
  expect(store.delete(archived).current).toEqual({ ...a, rounds: 2 });
  expect(db.select().from(passage).all()).toHaveLength(1);
  expect(db.select().from(round).all()).toHaveLength(2);
});

it('rolls back profile changes if writing the selection fails', () => {
  client.execSync("CREATE TRIGGER stop BEFORE INSERT ON setting BEGIN SELECT RAISE(ABORT,'stop'); END");
  expect(() => store.add('A', profileColors.jade)).toThrow();
  expect(store.read().active).toEqual([]);
});

import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';
import * as fc from 'fast-check';
import { version } from '../../../scripts/data/synthetic.json';
import { BackupError, parseBackup, serializeBackup, type Backup } from '@/domain/backup';
import { getSetting, setSetting } from '@/settings/store';
import { exportFile, previewFile, RestoreError } from '../backup';
import { profiles } from '../profiles';
import { rounds } from '../rounds';
import { history, session } from '../schema';
import { initializeUserDb, type UserDb } from '../user';

jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

const uuid = (n: number) => '01234567-abcd-7000-8000-' + String(n).padStart(12, '0');
function fixture(): Backup {
  return {
    format: 'memo-daftar-backup',
    schemaVersion: 1,
    appVersion: '1',
    exportedAt: 100,
    quranDataVersion: version,
    profiles: [{ id: uuid(1), name: 'Noor', color: '#112233', createdAt: 1, archivedAt: null }],
    passages: [{ id: uuid(2), profileId: uuid(1), startAyah: 2, endAyah: 2, createdAt: 2, lastRoundAt: 3 }],
    rounds: [
      {
        id: uuid(3),
        profileId: uuid(1),
        passageId: uuid(2),
        status: 'active',
        startedAt: 3,
        endedAt: null,
        activeMs: 1,
        revealedStartAyah: 1,
        revealedEndAyah: 2,
        quranDataVersion: version,
      },
    ],
    marks: [
      {
        id: uuid(4),
        roundId: uuid(3),
        type: 'mutashabih',
        startWord: 13,
        endWord: 14,
        wordCount: 2,
        textSnapshot: [' 🟢 e\u0301  ', 'a b'],
        quranDataVersion: 'older-snapshot',
        linkedAyah: 3,
        createdAt: 4,
      },
    ],
    settings: {
      theme: 'dark',
      current_profile_id: uuid(1),
      tips_enabled: '0',
      hidden_types: '[ "forgot" ]',
      quran_font_scale: '1.25',
      show_weak_spots_default: 'false',
    },
  };
}

let db: UserDb, client: SQLiteDatabase;
beforeEach(() => {
  client = openDatabaseSync(':memory:');
  db = initializeUserDb(client);
  setSetting('language', 'ar', db);
  setSetting('rtl_reload_guard', 'ar', db);
});
afterEach(() => client.closeSync());
const preview = (b: Backup) => previewFile(JSON.stringify(b), db);
const dump = () => exportFile('1', db, 100);
const store = () =>
  rounds({ version, visible: () => ({ startWord: 1, endWord: 26 }), snapshot: () => ['fiction'] }, db);

it.each(['merge', 'replace'] as const)(
  'previews without writes and restores on a fresh install via %s',
  (mode) => {
    const before = dump();
    const p = preview(fixture());
    expect(p.incoming).toEqual({ profiles: 1, passages: 1, rounds: 1, marks: 1 });
    expect(dump()).toBe(before);
    p.confirm(mode);
    expect(dump()).toBe(serializeBackup(fixture()));
    expect(getSetting('language', db)).toBe('ar');
    expect(getSetting('rtl_reload_guard', db)).toBe('ar');
    expect(store().active(uuid(1))?.state).toMatchObject({
      history: [],
      selection: null,
      marks: fixture().marks,
    });
  },
);

it('round trips repeated replacements with byte-exact snapshots and portable settings', () => {
  fc.assert(
    fc.property(fc.string({ minLength: 1 }), fc.nat(), (slice, ms) => {
      const b = fixture();
      b.marks[0]!.textSnapshot[0] = slice;
      b.rounds[0]!.activeMs = ms;
      preview(b).confirm('replace');
      const first = dump();
      expect(first).toBe(serializeBackup(b));
      previewFile(first, db).confirm('replace');
      expect(dump()).toBe(first);
    }),
    { numRuns: 25 },
  );
});

it('merges missing preferences, keeps current selection, and replaces all portable records on request', () => {
  const existing = profiles(db).add('Mira', '#223344').current!;
  setSetting('theme', 'light', db);
  setSetting('onboarding_name', 'draft', db);
  preview(fixture()).confirm('merge');
  expect(profiles(db).read().current?.id).toBe(existing.id);
  expect(profiles(db).read().active).toHaveLength(2);
  expect(getSetting('tips_enabled', db)).toBe('0');
  expect(getSetting('theme', db)).toBe('light');
  expect(getSetting('onboarding_name', db)).toBeNull();
  const incoming = fixture();
  delete incoming.settings.tips_enabled;
  preview(incoming).confirm('replace');
  expect(getSetting('tips_enabled', db)).toBeNull();
  expect(dump()).toBe(serializeBackup(incoming));
});

it('maps the same range to one passage and completes the old active slot before adding another', () => {
  preview(fixture()).confirm('replace');
  const b = fixture();
  b.passages[0]!.id = uuid(5);
  b.rounds[0]!.passageId = uuid(5);
  b.rounds.unshift({ ...b.rounds[0]!, id: uuid(6), startedAt: 10 });
  Object.assign(b.rounds[1]!, { status: 'done', endedAt: 8 });
  b.profiles[0]!.name = 'Tied';
  b.marks[0]!.linkedAyah = 5;
  preview(b).confirm('merge');
  preview(b).confirm('merge');
  const result = parseBackup(dump());
  expect(result.profiles[0]!.name).toBe('Noor');
  expect(result.marks[0]!.linkedAyah).toBe(3);
  expect(result.passages).toEqual([{ ...fixture().passages[0], lastRoundAt: 10 }]);
  expect(result.rounds.map((r) => r.passageId)).toEqual([uuid(2), uuid(2)]);
  expect(store().active(uuid(1))?.state.round.id).toBe(uuid(6));
});

it('preserves untouched history, invalidates updated sessions and rejects handles at revision zero', () => {
  preview(fixture()).confirm('merge');
  const stale = store().active(uuid(1))!;
  preview(fixture()).confirm('replace');
  expect(() => stale.dispatch({ kind: 'tap', word: 1 })).toThrow('Stale');
  const h = store().active(uuid(1))!;
  h.dispatch({ kind: 'tap', word: 1 });
  h.dispatch({ kind: 'toggle', type: 'forgot' });
  setSetting(`round_weak_${uuid(3)}`, '0', db);
  preview(fixture()).confirm('merge');
  expect(store().active(uuid(1))!.state.history).toHaveLength(1);
  const changed = fixture();
  Object.assign(changed.marks[0]!, { createdAt: 5, linkedAyah: 4 });
  preview(changed).confirm('merge');
  expect(store().active(uuid(1))!.state.marks[0]!.linkedAyah).toBe(4);
  expect(db.select().from(history).all()).toEqual([]);
  expect(db.select().from(session).all()).toEqual([]);
  expect(getSetting(`round_weak_${uuid(3)}`, db)).toBeNull();
  expect(() => h.dispatch({ kind: 'undo' })).toThrow('Stale');
});

it('refuses owner changes, duplicate slots, spans and incompatible versions without any writes', () => {
  preview(fixture()).confirm('merge');
  const before = dump();
  const conflict = (mutate: (b: Backup) => void) => {
    const b = fixture();
    mutate(b);
    expect(() => preview(b).confirm('merge')).toThrow('conflict');
    expect(dump()).toBe(before);
  };
  conflict((b) => {
    b.passages[0]!.startAyah = 1;
  });
  conflict((b) => {
    b.profiles[0]!.id =
      b.settings.current_profile_id =
      b.rounds[0]!.profileId =
      b.passages[0]!.profileId =
        uuid(9);
    b.rounds[0]!.passageId = b.passages[0]!.id = uuid(8);
  });
  conflict((b) => {
    b.marks[0]!.id = uuid(8);
  });
  conflict((b) => {
    b.rounds[0]!.id = b.marks[0]!.roundId = uuid(8);
    b.marks[0]!.id = uuid(9);
  });
  conflict((b) => {
    b.rounds[0]!.id = b.marks[0]!.roundId = uuid(8);
  });
  const bad = fixture();
  bad.quranDataVersion = 'future';
  expect(() => preview(bad)).toThrow(RestoreError);
  const wrong = fixture();
  wrong.rounds[0]!.quranDataVersion = 'future';
  expect(() => preview(wrong)).toThrow('incompatible');
  const outside = fixture();
  Object.assign(outside.marks[0]!, { startWord: 26, endWord: 27 });
  expect(() => preview(outside)).toThrow(BackupError);
  expect(dump()).toBe(before);
});

it.each(['merge', 'replace'] as const)(
  'rolls back late failure during %s and rejects stale previews',
  (mode) => {
    preview(fixture()).confirm('replace');
    const h = store().active(uuid(1))!;
    h.dispatch({ kind: 'tap', word: 1 });
    const p = preview(fixture());
    setSetting('theme', 'light', db);
    expect(() => p.confirm(mode)).toThrow('changed');
    const before = dump();
    const b = fixture();
    b.marks[0]!.createdAt++;
    client.execSync("CREATE TRIGGER fail BEFORE INSERT ON setting BEGIN SELECT RAISE(ABORT,'late'); END");
    expect(() => preview(b).confirm(mode)).toThrow();
    expect(dump()).toBe(before);
    expect(store().active(uuid(1))!.state.selection?.anchor).toBe(1);
    h.dispatch({ kind: 'tap', word: 2 });
  },
);

it('merges a profile-only export into a store with rounds and keeps the existing data version', () => {
  profiles(db).add('Mira', '#223344');
  const emptyRounds = dump();
  preview(fixture()).confirm('replace');
  previewFile(emptyRounds, db).confirm('merge');
  expect(profiles(db).read().active).toHaveLength(2);
  expect(parseBackup(dump()).rounds).toEqual(fixture().rounds);
});

it.each(['merge', 'replace'] as const)('uses the installed word boundaries for %s', (mode) => {
  const source = {
    version: 'alternate-test',
    read: { index: { ayah: (gid: number) => ({ endWord: gid === 1 ? 8 : gid * 10 }) } },
  };
  const b = fixture();
  const restore = () => previewFile(JSON.stringify(b), db, source);
  expect(restore).toThrow(RestoreError);
  b.quranDataVersion = b.rounds[0]!.quranDataVersion = source.version;
  expect(restore).toThrow(BackupError);
  Object.assign(b.marks[0]!, { startWord: 8, endWord: 9 });
  restore().confirm(mode);
  expect(dump()).toBe(serializeBackup(b));
  const before = dump();
  Object.assign(b.marks[0]!, { startWord: 20, endWord: 21 });
  expect(restore).toThrow(BackupError);
  expect(dump()).toBe(before);
});

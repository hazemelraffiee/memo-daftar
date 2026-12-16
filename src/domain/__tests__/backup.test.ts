import * as fc from 'fast-check';
import { BackupError, parseBackup, serializeBackup, type Backup } from '../backup';
import { MISTAKE_TYPE_IDS } from '../mistakeTypes';

function uuid(n: number) {
  return '01234567-abcd-7000-8000-' + String(n).padStart(12, '0');
}

const profile = { id: uuid(1), name: 'Test', color: '#123456', createdAt: 0, archivedAt: null };
const passage = {
  id: uuid(2),
  profileId: profile.id,
  startAyah: 2,
  endAyah: 3,
  createdAt: 1,
  lastRoundAt: 2,
};
const round = {
  id: uuid(3),
  profileId: profile.id,
  passageId: passage.id,
  status: 'active',
  startedAt: 2,
  endedAt: null,
  activeMs: 1,
  revealedStartAyah: 1,
  revealedEndAyah: 3,
  quranDataVersion: 'synthetic-a',
} as const;
const mark = {
  id: uuid(4),
  roundId: round.id,
  type: 'mutashabih',
  startWord: 1,
  endWord: 3,
  wordCount: 3,
  textSnapshot: [' 🟢 e\u0301  ', 'a b'],
  quranDataVersion: 'synthetic-b',
  linkedAyah: 6236,
  createdAt: 3,
} as const;
const sample: Backup = {
  format: 'memo-daftar-backup',
  schemaVersion: 1,
  appVersion: '0.1.0',
  quranDataVersion: 'synthetic-c',
  exportedAt: 10,
  profiles: [profile],
  passages: [passage],
  rounds: [round],
  marks: [{ ...mark, textSnapshot: [...mark.textSnapshot] }],
  settings: {
    theme: 'system',
    hidden_types: '[ "forgot" ]',
    quran_font_scale: '1.25',
    tips_enabled: 'true',
    show_weak_spots_default: '0',
    current_profile_id: profile.id,
  },
};

it('preserves canonical fields and exact snapshots across JSON and ignores extensions in both directions', () => {
  const extra = {
    ...sample,
    round_session: [{}],
    round_change: [{}],
    future: true,
    rounds: [{ ...round, selection: {}, history: [] }],
    marks: [{ ...sample.marks[0]!, note: 'local' }],
    settings: {
      ...sample.settings,
      language: 'ar',
      rtl_reload_guard: '1',
      other: 'local',
      constructor: 'local',
    },
  };
  expect(JSON.parse(serializeBackup(extra))).toEqual(sample);
  expect(parseBackup(JSON.stringify(extra))).toEqual(sample);
  expect(extra.settings.language).toBe('ar');
  expect(() => serializeBackup({ ...sample, profiles: [] })).toThrow(BackupError);
});

it('round trips empty and populated exports with fixed metadata and ordering', () => {
  const entry = fc.record({
    name: fc.string({ minLength: 1 }),
    archivedAt: fc.option(fc.nat()),
    activeMs: fc.nat(),
    done: fc.boolean(),
    types: fc.uniqueArray(fc.constantFrom(...MISTAKE_TYPE_IDS)),
    slice: fc.string({ minLength: 1 }),
    linked: fc.option(fc.integer({ min: 1, max: 6236 })),
  });
  fc.assert(
    fc.property(fc.array(entry), fc.nat(), (entries, exportedAt) => {
      const data: Backup = {
        ...sample,
        exportedAt,
        profiles: [],
        passages: [],
        rounds: [],
        marks: [],
        settings: {},
      };
      for (const [i, e] of entries.entries()) {
        const profileId = uuid(i * 10),
          passageId = uuid(i * 10 + 1),
          roundId = uuid(i * 10 + 2);
        data.profiles.push({ ...profile, id: profileId, name: e.name, archivedAt: e.archivedAt });
        data.passages.push({ ...passage, id: passageId, profileId });
        data.rounds.push({
          ...round,
          id: roundId,
          profileId,
          passageId,
          activeMs: e.activeMs,
          status: e.done ? 'done' : 'active',
          endedAt: e.done ? 2 + e.activeMs : null,
        });
        e.types.forEach((type, j) =>
          data.marks.push({
            ...mark,
            id: uuid(i * 10 + 3 + j),
            roundId,
            type,
            textSnapshot: [e.slice, ...mark.textSnapshot],
            linkedAyah: type === 'mutashabih' ? e.linked : null,
          }),
        );
      }
      const first = serializeBackup(data);
      const parsed = parseBackup(first);
      expect(parsed).toEqual(data);
      expect(serializeBackup(parsed)).toBe(first);
    }),
  );
});

it('distinguishes future versions before interpreting their payload', () => {
  expect(() => parseBackup(JSON.stringify({ format: sample.format, schemaVersion: 2 }))).toThrow(
    new BackupError('newer-version'),
  );
  for (const raw of ['', '{', 'null', '[]', 'false', '"private"', '{"format":1}']) {
    expect(() => parseBackup(raw)).toThrow(new BackupError('invalid'));
  }
});

it('rejects missing required fields, including nullable columns', () => {
  for (const row of [sample, profile, passage, round, sample.marks[0]]) {
    for (const field of Object.keys(row!)) {
      const raw = JSON.stringify(sample, function (key, value) {
        return this === row && key === field ? undefined : value;
      });
      expect(() => parseBackup(raw)).toThrow(BackupError);
    }
  }
});

it('rejects malformed values, orphan rows, collisions and incompatible relationships', () => {
  const bad = [
    { format: 'other' },
    { schemaVersion: '1' },
    { schemaVersion: 0 },
    { schemaVersion: 1.5 },
    { appVersion: '' },
    { quranDataVersion: null },
    { exportedAt: 2 ** 53 },
    { profiles: {} },
    { marks: [null] },
    { profiles: [profile, { ...profile, id: profile.id.toUpperCase() }] },
    ...[
      { id: 'bad' },
      { id: uuid(1).replace('-7', '-4') },
      { id: uuid(1).replace('-8', '-0') },
      { name: 'a\0b' },
      { color: 1 },
      { archivedAt: -1 },
    ].map((p) => ({ profiles: [{ ...profile, ...p }] })),
    { passages: [passage, { ...passage, id: uuid(5) }] },
    ...[
      { profileId: uuid(9) },
      { startAyah: 0 },
      { startAyah: 4 },
      { endAyah: 6237 },
      { lastRoundAt: 0.1 },
    ].map((p) => ({ passages: [{ ...passage, ...p }] })),
    { profiles: [profile, { ...profile, id: uuid(9) }], rounds: [{ ...round, profileId: uuid(9) }] },
    { rounds: [round, { ...round, id: uuid(5) }] },
    ...[
      { passageId: uuid(9) },
      { status: 'done' },
      { status: 'paused' },
      { endedAt: 5 },
      { activeMs: -1 },
      { revealedStartAyah: 3 },
      { revealedEndAyah: 2 },
      { revealedEndAyah: 6237 },
    ].map((p) => ({ rounds: [{ ...round, ...p }] })),
    { marks: [mark, { ...mark, id: uuid(5) }] },
    ...[
      { roundId: uuid(9) },
      { type: 'unknown', linkedAyah: null },
      { type: 'forgot' },
      { linkedAyah: 6237 },
      { startWord: 0 },
      { endWord: 77430 },
      { endWord: 0 },
      { wordCount: 2 },
      { textSnapshot: '[]' },
      { textSnapshot: [] },
      { textSnapshot: [''] },
      { textSnapshot: [1] },
      { textSnapshot: ['\ud800'] },
      { textSnapshot: ['a', 'b', 'c', 'd'] },
    ].map((p) => ({ marks: [{ ...mark, ...p }] })),
    ...[
      [],
      null,
      { theme: 'invalid' },
      { tips_enabled: true },
      { show_weak_spots_default: '?' },
      { hidden_types: '[' },
      { hidden_types: '["unknown"]' },
      { hidden_types: '["forgot","forgot"]' },
      { current_profile_id: uuid(9) },
      { quran_font_scale: '0' },
    ].map((settings) => ({ settings })),
  ];
  for (const patch of bad)
    expect(() => parseBackup(JSON.stringify({ ...sample, ...patch }))).toThrow(new BackupError('invalid'));
});

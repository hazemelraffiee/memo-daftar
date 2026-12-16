import { isMistakeTypeId } from './mistakeTypes';
import type { Mark, Round } from './round';

const format = 'memo-daftar-backup';
const schemaVersion = 1;

interface Profile {
  id: string;
  name: string;
  color: string;
  createdAt: number;
  archivedAt: number | null;
}

interface Passage {
  id: string;
  profileId: string;
  startAyah: number;
  endAyah: number;
  createdAt: number;
  lastRoundAt: number | null;
}

export interface Backup {
  format: typeof format;
  schemaVersion: typeof schemaVersion;
  appVersion: string;
  quranDataVersion: string;
  exportedAt: number;
  profiles: Profile[];
  passages: Passage[];
  rounds: Round[];
  marks: Mark[];
  settings: Record<string, string>;
}

// Never include input values in diagnostics. P5 can localize by error code.
export class BackupError extends Error {
  constructor(readonly code: 'invalid' | 'newer-version') {
    super(
      code === 'invalid'
        ? 'Invalid Memo Daftar backup'
        : 'This backup requires a newer version of Memo Daftar',
    );
  }
}

function check(condition: unknown): asserts condition {
  if (!condition) throw new BackupError('invalid');
}

function json(input: string): unknown {
  try {
    return JSON.parse(input);
  } catch {
    throw new BackupError('invalid');
  }
}

type Row = Record<string, unknown>;
function object(value: unknown): asserts value is Row {
  check(value !== null && typeof value === 'object' && !Array.isArray(value));
}

function text(value: unknown) {
  check(
    typeof value === 'string' && value.length && !value.includes('\0') && !/[\uD800-\uDFFF]/u.test(value),
  );
  return value;
}

function id(value: unknown) {
  const uuid = text(value);
  check(/^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(uuid));
  return uuid.toLowerCase();
}

function integer(value: unknown, min = 0, max = Number.MAX_SAFE_INTEGER) {
  check(typeof value === 'number' && Number.isSafeInteger(value) && value >= min && value <= max);
  return value;
}

function optionalTime(value: unknown) {
  return value === null ? null : integer(value);
}

function unique(seen: Set<string>, key: string) {
  check(!seen.has(key));
  seen.add(key);
}

function rows<T extends { id: string }>(value: unknown, read: (row: Row) => T) {
  check(Array.isArray(value));
  const result = new Map<string, T>();
  for (const row of value) {
    object(row);
    const item = read(row);
    check(!result.has(item.id));
    result.set(item.id, item);
  }
  return result;
}

function settings(value: unknown, profiles: Map<string, Profile>) {
  object(value);
  const result: Record<string, string> = {};
  // Explicit portable keys only, even when serializing a complete settings table.
  for (const key of [
    'theme',
    'hidden_types',
    'quran_font_scale',
    'tips_enabled',
    'show_weak_spots_default',
    'current_profile_id',
  ]) {
    if (!Object.hasOwn(value, key)) continue;
    const raw = text(value[key]);
    switch (key) {
      case 'theme':
        check(['system', 'light', 'dark'].includes(raw));
        break;
      case 'hidden_types': {
        const types = json(raw);
        check(Array.isArray(types) && types.every(isMistakeTypeId) && new Set(types).size === types.length);
        break;
      }
      case 'quran_font_scale':
        check(/^\d+(\.\d+)?$/.test(raw) && Number.isFinite(Number(raw)) && Number(raw) > 0);
        break;
      case 'current_profile_id':
        result[key] = id(raw);
        check(profiles.has(result[key]));
        continue;
      default:
        check(['true', 'false', '1', '0'].includes(raw));
    }
    result[key] = raw;
  }
  return result;
}

// Both directions project only v1 fields. Keep row order and historical snapshot strings intact.
function validate(input: unknown): Backup {
  object(input);
  check(input.format === format);
  if (integer(input.schemaVersion, 1) > schemaVersion) throw new BackupError('newer-version');
  const profiles = rows<Profile>(input.profiles, (r) => ({
    id: id(r.id),
    name: text(r.name),
    color: text(r.color),
    createdAt: integer(r.createdAt),
    archivedAt: optionalTime(r.archivedAt),
  }));
  const ranges = new Set<string>();
  const passages = rows<Passage>(input.passages, (r) => {
    const profileId = id(r.profileId);
    check(profiles.has(profileId));
    const startAyah = integer(r.startAyah, 1, 6236);
    const endAyah = integer(r.endAyah, startAyah, 6236);
    unique(ranges, [profileId, startAyah, endAyah].join('/'));
    return {
      id: id(r.id),
      profileId,
      startAyah,
      endAyah,
      createdAt: integer(r.createdAt),
      lastRoundAt: optionalTime(r.lastRoundAt),
    };
  });
  const active = new Set<string>();
  const rounds = rows<Round>(input.rounds, (r) => {
    const profileId = id(r.profileId);
    const passageId = id(r.passageId);
    const passage = passages.get(passageId);
    check(passage && passage.profileId === profileId);
    const status = r.status;
    const endedAt = optionalTime(r.endedAt);
    check(status === 'active' || status === 'done');
    check((status === 'active') === (endedAt === null));
    if (status === 'active') unique(active, profileId);
    return {
      id: id(r.id),
      profileId,
      passageId,
      status,
      startedAt: integer(r.startedAt),
      endedAt,
      activeMs: integer(r.activeMs),
      revealedStartAyah: integer(r.revealedStartAyah, 1, passage.startAyah),
      revealedEndAyah: integer(r.revealedEndAyah, passage.endAyah, 6236),
      quranDataVersion: text(r.quranDataVersion),
    };
  });
  const spans = new Set<string>();
  const marks = rows<Mark>(input.marks, (r) => {
    const roundId = id(r.roundId);
    const round = rounds.get(roundId);
    const type = r.type;
    check(round && isMistakeTypeId(type));
    const startWord = integer(r.startWord, 1, 77429);
    const endWord = integer(r.endWord, startWord, 77429);
    const wordCount = endWord - startWord + 1;
    check(r.wordCount === wordCount);
    unique(spans, [roundId, type, startWord, endWord].join('/'));
    const linkedAyah = r.linkedAyah === null ? null : integer(r.linkedAyah, 1, 6236);
    check(linkedAyah === null || type === 'mutashabih');
    const slices = r.textSnapshot;
    check(
      Array.isArray(slices) &&
        slices.length > 0 &&
        slices.length <= wordCount &&
        slices.length <= round.revealedEndAyah - round.revealedStartAyah + 1,
    );
    return {
      id: id(r.id),
      roundId,
      type,
      startWord,
      endWord,
      wordCount,
      textSnapshot: Array.from(slices, text),
      quranDataVersion: text(r.quranDataVersion),
      linkedAyah,
      createdAt: integer(r.createdAt),
    };
  });
  return {
    format,
    schemaVersion,
    appVersion: text(input.appVersion),
    quranDataVersion: text(input.quranDataVersion),
    exportedAt: integer(input.exportedAt),
    profiles: [...profiles.values()],
    passages: [...passages.values()],
    rounds: [...rounds.values()],
    marks: [...marks.values()],
    settings: settings(input.settings, profiles),
  };
}

export function serializeBackup(data: Omit<Backup, 'format' | 'schemaVersion'>): string {
  return JSON.stringify(validate({ ...data, format, schemaVersion }));
}

export function parseBackup(input: string): Backup {
  return validate(json(input));
}

import { eq, notInArray } from 'drizzle-orm';
import { version as syntheticVersion } from '../../scripts/data/synthetic.json';
import { BackupError, parseBackup, serializeBackup, type Backup } from '@/domain/backup';
import { restored } from './restoreEpoch';
import { history, mark, passage, profile, round, session, setting } from './schema';
import { getUserDb, type UserDb } from './user';

export type Mode = 'merge' | 'replace';
export class RestoreError extends Error {
  constructor(readonly code: 'incompatible' | 'conflict' | 'changed') {
    super(code);
  }
}

function snapshot(db: UserDb, appVersion: string, exportedAt: number) {
  const rounds = db.select().from(round).all();
  return serializeBackup({
    appVersion,
    exportedAt,
    quranDataVersion: rounds[0]?.quranDataVersion ?? 'none',
    profiles: db.select().from(profile).all(),
    passages: db.select().from(passage).all(),
    rounds,
    marks: db.select().from(mark).all(),
    settings: Object.fromEntries(
      db
        .select()
        .from(setting)
        .all()
        .map(({ key, value }) => [key, value]),
    ),
  });
}

export function exportFile(appVersion: string, db = getUserDb(), now = Date.now()) {
  return db.transaction(() => snapshot(db, appVersion, now));
}

function byId<T extends { id: string }>(rows: T[]) {
  return new Map(rows.map((row) => [row.id, row]));
}

type PassageSource = {
  version: string;
  read: { index: { ayah(gid: number): { endWord: number } } };
};

// Profile-only installs can still read backups from the frozen synthetic generator.
function syntheticBlock(word: number) {
  const split = 2597 * 13;
  return word <= split ? Math.ceil(word / 13) : 2597 + Math.ceil((word - split) / 12);
}

function segmentation(source: PassageSource | null) {
  if (!source) return { version: syntheticVersion, block: syntheticBlock };
  return {
    version: source.version,
    block(word: number) {
      let low = 1,
        high = 6236;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (source.read.index.ayah(mid).endWord < word) low = mid + 1;
        else high = mid;
      }
      return low;
    },
  };
}

type Segmentation = ReturnType<typeof segmentation>;

function validateFile(file: Backup, { version, block }: Segmentation) {
  const rounds = byId(file.rounds);
  if (
    file.rounds.length &&
    (file.quranDataVersion !== version || file.rounds.some((r) => r.quranDataVersion !== version))
  )
    throw new RestoreError('incompatible');
  if (
    !file.profiles.some((p) => p.archivedAt === null) ||
    file.profiles.some((p) => !p.name.trim() || !/^#[a-f0-9]{6}$/i.test(p.color)) ||
    file.profiles.some((p) => p.id === file.settings.current_profile_id && p.archivedAt !== null) ||
    file.exportedAt > 8640000000000000 ||
    file.rounds.some((r) => r.startedAt > 8640000000000000) ||
    file.marks.some((m) => {
      const r = rounds.get(m.roundId)!;
      return (
        block(m.startWord) < r.revealedStartAyah ||
        block(m.endWord) > r.revealedEndAyah ||
        block(m.endWord) - block(m.startWord) + 1 !== m.textSnapshot.length
      );
    })
  )
    throw new BackupError('invalid');
}

function requireMatch(ok: boolean) {
  if (!ok) throw new RestoreError('conflict');
}

function merge(local: Backup, file: Backup, index: Segmentation) {
  const profiles = byId(local.profiles),
    passages = byId(local.passages),
    rounds = byId(local.rounds),
    marks = byId(local.marks);
  for (const p of file.profiles) {
    const old = profiles.get(p.id);
    if (!old || p.createdAt > old.createdAt) profiles.set(p.id, p);
  }
  const key = (p: Backup['passages'][number]) => [p.profileId, p.startAyah, p.endAyah].join('/');
  const ranges = new Map(local.passages.map((p) => [key(p), p.id]));
  const aliases = new Map<string, string>();
  for (const p of file.passages) {
    const same = passages.get(p.id);
    requireMatch(!same || key(same) === key(p));
    const id = ranges.get(key(p)) ?? p.id;
    aliases.set(p.id, id);
    const old = passages.get(id);
    if (!old || p.createdAt > old.createdAt) passages.set(id, { ...p, id });
  }
  for (const r of file.rounds) {
    const old = rounds.get(r.id);
    const passageId = aliases.get(r.passageId)!;
    requireMatch(
      !old ||
        (old.profileId === r.profileId &&
          old.passageId === passageId &&
          old.quranDataVersion === r.quranDataVersion),
    );
    if (!old || (r.endedAt ?? -1) > (old.endedAt ?? -1)) rounds.set(r.id, { ...r, passageId });
  }
  for (const m of file.marks) {
    const old = marks.get(m.id);
    requireMatch(!old || old.roundId === m.roundId);
    if (!old || m.createdAt > old.createdAt) marks.set(m.id, m);
  }
  const latest = new Map<string, number>();
  for (const r of rounds.values())
    latest.set(r.passageId, Math.max(latest.get(r.passageId) ?? 0, r.startedAt));
  for (const id of aliases.values()) {
    const p = passages.get(id)!;
    const lastRoundAt = latest.get(id) ?? null;
    if (lastRoundAt !== p.lastRoundAt) passages.set(id, { ...p, lastRoundAt });
  }
  const result = {
    ...file,
    quranDataVersion: file.rounds.length ? file.quranDataVersion : local.quranDataVersion,
    profiles: [...profiles.values()],
    passages: [...passages.values()],
    rounds: [...rounds.values()],
    marks: [...marks.values()],
    settings: { ...file.settings, ...local.settings },
  };
  // Check the combined graph too: active slots, exact spans, selection and reveal bounds.
  try {
    serializeBackup(result);
    validateFile(result, index);
  } catch {
    throw new RestoreError('conflict');
  }
  return result;
}

function apply(db: UserDb, local: Backup, file: Backup, mode: Mode, index: Segmentation) {
  const replace = mode === 'replace';
  const next = replace ? file : merge(local, file, index);
  if (replace) {
    db.delete(profile).run();
    db.delete(setting)
      .where(notInArray(setting.key, ['language', 'rtl_reload_guard']))
      .run();
  }
  const oldProfiles = byId(replace ? [] : local.profiles),
    oldPassages = byId(replace ? [] : local.passages);
  const oldRounds = byId(replace ? [] : local.rounds),
    oldMarks = byId(replace ? [] : local.marks);
  for (const p of next.profiles)
    if (oldProfiles.get(p.id) !== p)
      db.insert(profile).values(p).onConflictDoUpdate({ target: profile.id, set: p }).run();
  for (const p of next.passages)
    if (oldPassages.get(p.id) !== p)
      db.insert(passage).values(p).onConflictDoUpdate({ target: passage.id, set: p }).run();
  const changed = new Set<string>();
  // Existing rounds precede new ones, freeing any completed active slot first.
  for (const r of next.rounds)
    if (oldRounds.get(r.id) !== r) {
      db.insert(round).values(r).onConflictDoUpdate({ target: round.id, set: r }).run();
      if (oldRounds.has(r.id)) changed.add(r.id);
    }
  const edits = next.marks.filter((m) => oldMarks.get(m.id) !== m);
  for (const m of edits) if (oldMarks.has(m.id)) db.delete(mark).where(eq(mark.id, m.id)).run();
  for (const m of edits) {
    db.insert(mark).values(m).run();
    if (oldRounds.has(m.roundId)) changed.add(m.roundId);
  }
  for (const id of changed) {
    db.delete(session).where(eq(session.roundId, id)).run();
    db.delete(history).where(eq(history.roundId, id)).run();
    db.delete(setting)
      .where(eq(setting.key, 'round_weak_' + id))
      .run();
  }
  for (const [key, value] of Object.entries(next.settings))
    db.insert(setting)
      .values({ key, value })
      .onConflictDoUpdate({ target: setting.key, set: { value } })
      .run();
  db.delete(setting).where(eq(setting.key, 'onboarding_name')).run();
}

export function previewFile(input: string, db = getUserDb(), source: PassageSource | null = null) {
  const file = parseBackup(input);
  const index = segmentation(source);
  validateFile(file, index);
  const before = exportFile('local', db, 0);
  const local = parseBackup(before);
  const counts = (b: Backup) => ({
    profiles: b.profiles.length,
    passages: b.passages.length,
    rounds: b.rounds.length,
    marks: b.marks.length,
  });
  return {
    incoming: counts(file),
    local: counts(local),
    exportedAt: file.exportedAt,
    confirm(mode: Mode) {
      db.transaction(() => {
        if (snapshot(db, 'local', 0) !== before) throw new RestoreError('changed');
        apply(db, local, file, mode, index);
      });
      restored(db);
    },
  };
}

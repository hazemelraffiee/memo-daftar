import { and, asc, count, desc, eq, gte, isNotNull, lte, type SQL } from 'drizzle-orm';
import type { SQLiteDatabase } from 'expo-sqlite';
import { diff } from '../domain/diff';
import { ranges, type Ayah } from '../domain/ranges';
import { comparison, trend } from '../domain/trend';
import { mapTiles, mapWindow } from '../domain/weakMap';
import { weakness } from '../domain/weakness';
import { mark, passage, round } from './schema';
import { getUserDb } from './user';

export function analysis(source: SQLiteDatabase, db = getUserDb()) {
  const rows = source.getAllSync<Ayah>(
    'SELECT gid,surah,number,page,juz,hizb,quarter,first_word AS startWord,last_word AS endWord FROM ayah ORDER BY gid',
  );
  const index = ranges(rows);

  function words(gid: number) {
    const row = index.ayah(gid);
    const tokens = source.getAllSync<{ text: string }>(
      'SELECT text FROM word WHERE ayah=? ORDER BY position',
      gid,
    );
    if (tokens.length !== row.endWord - row.startWord + 1) throw new Error('Missing words');
    return tokens.map((token) => token.text);
  }

  // One snapshot, including unmarked rounds. Never load text snapshots or edit history.
  function finished(profileId: string, filter: SQL | undefined) {
    const rows = db
      .select({
        id: round.id,
        startedAt: round.startedAt,
        activeMs: round.activeMs,
        start: round.revealedStartAyah,
        end: round.revealedEndAyah,
        hit: { type: mark.type, startWord: mark.startWord, endWord: mark.endWord },
      })
      .from(round)
      .leftJoin(mark, eq(round.id, mark.roundId))
      .where(and(eq(round.profileId, profileId), eq(round.status, 'done'), filter))
      .orderBy(asc(round.startedAt), asc(round.id))
      .all();
    type Row = (typeof rows)[number];
    const attempts: (Omit<Row, 'hit'> & { marks: NonNullable<Row['hit']>[] })[] = [];
    for (const { hit, ...row } of rows) {
      if (attempts.at(-1)?.id !== row.id) attempts.push({ ...row, marks: [] });
      if (hit) attempts.at(-1)!.marks.push(hit);
    }
    return attempts;
  }

  function covering(profileId: string, startAyah: number, endAyah: number) {
    const window = index.range(startAyah, endAyah);
    const attempts = finished(
      profileId,
      and(lte(round.revealedStartAyah, endAyah), gte(round.revealedEndAyah, startAyah)),
    );
    const scores = weakness(
      window,
      attempts.reverse().map(({ start, end, marks }) => ({ ...index.range(start, end), marks })),
    );
    return { scores, attempts };
  }

  function history(profileId: string, passageId: string) {
    return trend(finished(profileId, eq(round.passageId, passageId)));
  }

  return {
    index,
    history,
    passageFor(profileId: string, id: string) {
      return db
        .select()
        .from(passage)
        .where(and(eq(passage.profileId, profileId), eq(passage.id, id)))
        .get();
    },
    // Bound Home reads to the most recent points. Match history's order including ties.
    totals(profileId: string, passageId: string, limit = -1) {
      return db
        .select({
          id: round.id,
          startedAt: round.startedAt,
          activeMs: round.activeMs,
          version: round.quranDataVersion,
          total: count(mark.id),
        })
        .from(round)
        .leftJoin(mark, eq(round.id, mark.roundId))
        .where(and(eq(round.profileId, profileId), eq(round.passageId, passageId), eq(round.status, 'done')))
        .groupBy(round.id)
        .orderBy(desc(round.startedAt), desc(round.id))
        .limit(limit)
        .all()
        .reverse();
    },
    compare: (profileId: string, passageId: string, id: string) =>
      comparison(history(profileId, passageId), id),
    recent(profileId: string, limit = 10) {
      if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('Invalid limit');
      return db
        .select()
        .from(passage)
        .where(and(eq(passage.profileId, profileId), isNotNull(passage.lastRoundAt)))
        .orderBy(desc(passage.lastRoundAt), desc(passage.id))
        .limit(limit)
        .all();
    },
    weakness(profileId: string, startAyah: number, endAyah: number) {
      return covering(profileId, startAyah, endAyah).scores;
    },
    weakMap(profileId: string, path: readonly number[]) {
      const window = mapWindow(rows, path);
      if (!window) return;
      const { scores, attempts } = covering(profileId, window.startAyah, window.endAyah);
      const tiles = mapTiles(
        window,
        scores,
        attempts.map(({ start, end }) => ({ startAyah: start, endAyah: end })),
      );
      return { unit: window.unit, tiles, scores, empty: !attempts.length };
    },
    diff: (a: number, b: number) => diff(words(a), words(b)),
  };
}

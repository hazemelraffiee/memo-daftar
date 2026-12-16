import type { SQLiteDatabase } from 'expo-sqlite';
import { diff } from '@/domain/diff';
import type { ranges } from '@/domain/ranges';
import { slices } from './slices';

type Group = { id: number; note: string; members: number[] };
type Candidate = { gid: number; curated: boolean; score: number };

// Optional metadata must never prevent marking. Keep only references in the
// shared index and read byte slices on demand for visible comparisons.
export function similar(client: SQLiteDatabase, index: ReturnType<typeof ranges>) {
  const groups = new Map<number, Group[]>();
  const pairs = new Map<number, Map<number, number>>();
  try {
    const rows = client.getAllSync<{ id: number; note: string; ayah: number }>(
      `SELECT g.id,g.note,m.ayah FROM mutashabih_group g
       JOIN mutashabih_group_ayah m ON g.id=m.group_id
       JOIN ayah a ON a.gid=m.ayah ORDER BY g.id,m.ayah`,
    );
    let group: Group | undefined;
    for (const { id, note, ayah } of rows) {
      if (!note?.trim()) continue;
      if (group?.id !== id) group = { id, note, members: [] };
      group.members.push(ayah);
      groups.set(ayah, [...(groups.get(ayah) ?? []), group]);
    }
  } catch {
    groups.clear();
  }
  function add(a: number, b: number, score: number) {
    const targets = pairs.get(a) ?? new Map<number, number>();
    targets.set(b, score);
    pairs.set(a, targets);
  }
  try {
    for (const { a, b, score } of client.getAllSync<{ a: number; b: number; score: number }>(
      'SELECT p.a,p.b,p.score FROM similar_pair p JOIN ayah x ON x.gid=p.a JOIN ayah y ON y.gid=p.b WHERE p.a<p.b AND score BETWEEN 0 AND 1',
    )) {
      add(a, b, score);
      add(b, a, score);
    }
  } catch {
    pairs.clear();
  }

  function compare(a: number, b: number) {
    try {
      const first = slices(client, index.ayah(a)),
        second = slices(client, index.ayah(b));
      const changes = diff(
        first.map((w) => w.body),
        second.map((w) => w.body),
      );
      return { first, second, changes, score: changes.common / Math.max(first.length, second.length) };
    } catch {
      return undefined;
    }
  }

  function ranked(ayah: number, members: number[], computed: boolean) {
    const choices: Candidate[] = [];
    const curated = new Set(members);
    const scores = pairs.get(ayah);
    for (const gid of new Set([...curated, ...(computed && scores ? scores.keys() : [])])) {
      if (gid === ayah) continue;
      const match = compare(ayah, gid);
      if (match) choices.push({ gid, curated: curated.has(gid), score: scores?.get(gid) ?? match.score });
    }
    return choices.sort(
      (a, b) => Number(b.curated) - Number(a.curated) || b.score - a.score || a.gid - b.gid,
    );
  }
  const notes = (ayah: number) => groups.get(ayah) ?? [];
  const ordered = [...groups.keys()].sort((a, b) => a - b);
  return {
    notes,
    compare,
    tips: (start: number, end: number) => ordered.filter((gid) => gid >= start && gid <= end),
    related: (ayah: number, group: Group) => ranked(ayah, group.members, false),
    choices: (ayah: number) =>
      ranked(
        ayah,
        notes(ayah).flatMap((g) => g.members),
        true,
      ).slice(0, 5),
    origin(word: number) {
      return client.getFirstSync<{ ayah: number }>('SELECT ayah FROM word WHERE gid=?', word)?.ayah;
    },
  };
}

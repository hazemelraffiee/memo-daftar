import type { Ayah } from './ranges';
import { tint } from './weakness';

export const divisions = ['juz', 'surah', 'page'] as const;
type Bounds = { startAyah: number; endAyah: number };

// A surah or page may straddle its parent's boundary. Only descend into the intersection.
export function mapWindow(rows: readonly Ayah[], path: readonly number[]) {
  if (path.length > divisions.length) return;
  const selected = rows.filter((row) => path.every((id, i) => row[divisions[i]!] === id));
  if (!selected.length) return;
  return {
    rows: selected,
    unit: divisions[path.length],
    startAyah: selected[0]!.gid,
    endAyah: selected.at(-1)!.gid,
  };
}

export function mapTiles(
  window: NonNullable<ReturnType<typeof mapWindow>>,
  scores: ReadonlyMap<number, number>,
  rounds: readonly Bounds[],
) {
  const { rows, unit, startAyah, endAyah } = window;
  // Difference counts keep clean and overlapping rounds linear in rounds + ayat.
  const changes = new Int32Array(rows.length + 1);
  for (const round of rounds) {
    const from = Math.max(round.startAyah, startAyah) - startAyah;
    const until = Math.min(round.endAyah, endAyah) - startAyah + 1;
    if (from >= until) continue;
    changes[from] = changes[from]! + 1;
    changes[until] = changes[until]! - 1;
  }
  let active = 0;
  const tiles = new Map<
    number,
    { id: number; covered: number; total: number; level: ReturnType<typeof tint> }
  >();
  for (const [i, row] of rows.entries()) {
    active += changes[i]!;
    const id = unit ? row[unit] : row.gid;
    const tile = tiles.get(id) ?? { id, covered: 0, total: 0, level: 0 };
    tile.total++;
    if (active) {
      tile.covered++;
      for (let word = row.startWord; word <= row.endWord && tile.level < 3; word++) {
        const level = tint(scores.get(word) ?? 0);
        if (level > tile.level) tile.level = level;
      }
    }
    tiles.set(id, tile);
  }
  return [...tiles.values()];
}

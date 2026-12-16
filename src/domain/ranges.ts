import { checkAyah, type Span } from './round';

export type Shortcut = 'surah' | 'page' | 'juz' | 'hizb' | 'quarter';
export interface Ayah extends Span, Record<Shortcut, number> {
  gid: number;
  number: number;
}
export interface Address {
  surah: number;
  number: number;
}

export function ranges(rows: readonly Ayah[]) {
  // The verified asset is ordered by gid, with contiguous divisions and word IDs.
  const divisions: Record<Shortcut, Map<number, { first: Ayah; last: Ayah }>> = {
    surah: new Map(),
    page: new Map(),
    juz: new Map(),
    hizb: new Map(),
    quarter: new Map(),
  };
  const keys = Object.keys(divisions) as Shortcut[];
  for (const [index, row] of rows.entries()) {
    if (row.gid !== index + 1) throw new Error('Missing ayah');
    for (const key of keys) {
      const group = divisions[key].get(row[key]);
      if (group) group.last = row;
      else divisions[key].set(row[key], { first: row, last: row });
    }
  }

  function ayah(gid: number) {
    checkAyah(gid);
    const row = rows[gid - 1];
    if (!row) throw new Error('Missing ayah');
    return row;
  }

  function gid({ surah, number }: Address) {
    const group = divisions.surah.get(surah);
    if (!group || !Number.isInteger(number) || number < 1 || number > group.last.number)
      throw new Error('Invalid address');
    return group.first.gid + number - 1;
  }

  function range(startAyah: number, endAyah: number) {
    if (startAyah > endAyah) throw new Error('Reversed range');
    const startWord = ayah(startAyah).startWord,
      endWord = ayah(endAyah).endWord;
    const wordCount = endWord - startWord + 1;
    return {
      startAyah,
      endAyah,
      startWord,
      endWord,
      wordCount,
      estimatedSeconds: Math.ceil((wordCount * 60) / 80),
    };
  }

  return {
    ayah,
    gid,
    range,
    free: (start: Address, end: Address) => range(gid(start), gid(end)),
    shortcut(key: Shortcut, value: number) {
      const group = divisions[key].get(value);
      if (!group) throw new Error('Unknown shortcut');
      return range(group.first.gid, group.last.gid);
    },
  };
}

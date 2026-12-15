import { createHash } from 'node:crypto';
import { type HafsRow, type Metadata, type Boundaries } from './rows';

export function example(surah: number, number: number, tokens: string[], gap = ' ', prefix = '') {
  let text = prefix;
  const ranges = tokens.map((token, i): [number, number] => {
    if (i) text += gap;
    const start = Buffer.byteLength(text);
    text += token;
    return [start, Buffer.byteLength(text)];
  });
  text += surah === 2 && number === 286 ? ' ' : '\u00a0';
  text += String.fromCharCode(0xfc00 + number - 1);
  const row = {
    id: 1,
    sura_no: surah,
    aya_no: number,
    sura_name_ar: 'Synthetic',
    page: 1,
    jozz: 1,
    aya_text: text,
  };
  const offsets = { surah, number, ranges, sha256: hash(text) };
  return { row, offsets };
}
export function hash(text: string) {
  return createHash('sha256').update(text).digest('hex');
}

// Deliberately artificial distributions, including chapter lengths and navigation starts.
export function synthetic() {
  const rows: HafsRow[] = [],
    boundaries: Boundaries[] = [],
    metadata: Metadata[] = [],
    counts: number[] = [];
  const chapters = Array.from({ length: 114 }, (_, i) => ({
    number: i + 1,
    name_simple: 'Test',
    revelation: 'makkah' as const,
    ayah_count: [7, 286][i] ?? (i < 9 ? 100 : i === 112 ? 87 : i === 113 ? 6 : 50),
  }));
  for (const { number: surah, ayah_count } of chapters) {
    for (let n = 1; n <= ayah_count; n++) {
      const i = rows.length;
      const quarter =
        i < 384
          ? 1 + Math.floor((i * 24) / 384)
          : i < 986
            ? 25 + Math.floor(((i - 384) * 56) / 602)
            : 81 + Math.floor(((i - 986) * 160) / 5250);
      const count = i < 2597 ? 13 : 12;
      const tokens = sequence(i, count);
      if (n !== 1 && quarter !== metadata.at(-1)?.quarter) tokens[0] = '۞\u00a0' + tokens[0];
      const { row, offsets } = example(surah, n, tokens);
      rows.push({ ...row, id: i + 1, jozz: Math.ceil(quarter / 8), page: 1 + Math.floor((i * 604) / 6236) });
      boundaries.push(offsets);
      metadata.push({ surah, number: n, quarter, sajdah: 0 });
      counts.push(count);
    }
  }
  return { rows, boundaries, metadata, counts, chapters };
}

// Distinct two-letter tokens keep the candidate index sparse. The first 753
// pairs have controlled substitutions, including some below the cutoff.
function sequence(i: number, count: number) {
  const alphabet = 'بتثجحخدذرزسشصضطظعغفقكلمنهوي';
  const base = i < 1706 ? i - (i % 2) : i;
  let seed = Math.imul(base + 1, 2654435761);
  function letter() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return alphabet[seed >>> 28]!;
  }
  return Array.from({ length: count }, (_, j) => {
    const token = letter() + letter();
    return i !== base && j < (base < 1506 ? (base / 2) % 8 : 6) ? 'ي' + token : token;
  });
}

export function headings(ayahs: readonly { gid: number; surah: number; number: number }[]) {
  return ayahs.slice(0, 2102).map(({ surah, number: ayah }, i) => {
    const start = i < 1506 ? i - (i % 2) : i;
    const ayahsInGroup = ayahs.slice(start, start + (i < 1506 ? 2 : 1));
    const refs = ayahsInGroup.map(({ gid, surah, number }) => ({
      info: { id: gid, surah_id: surah, number },
      ayah_ids: [gid],
      ayah_to_number: null,
    }));
    return {
      surah,
      ayah,
      similar: Array.from({ length: i < 103 ? 3 : 2 }, () => ({ notes: 'Synthetic ' + start, ayahs: refs })),
    };
  });
}

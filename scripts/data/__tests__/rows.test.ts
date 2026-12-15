import { createHash } from 'node:crypto';
import { buildRows, decodeRows, readWords, type HafsRow, type Metadata, type Boundaries } from '../rows';

function example(surah: number, number: number, tokens: string[], gap = ' ', prefix = '') {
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
function hash(text: string) {
  return createHash('sha256').update(text).digest('hex');
}

test.each([
  [2, 181],
  [8, 6],
  [13, 37],
  [37, 130],
])('internal space at %i:%i', (s, n) => {
  const tokens = ['۞\u00a0X\u0651\u064e Yۖ', 'Z۩'];
  const { row, offsets } = example(s, n, tokens);
  const result = readWords(row, offsets);
  expect(result.words.map((w) => w.text)).toEqual(tokens);
  expect(result.end_text).toBe(row.aya_text.at(-1));
});
test.each([
  [15, 7],
  [27, 20],
  [36, 22],
])('adjacent at %i:%i', (s, n) => {
  const { row, offsets } = example(s, n, ['X', 'Y'], '');
  expect(readWords(row, offsets).words.map((w) => w.text)).toEqual(['X', 'Y']);
});
test('retains the leading space and distinguishes the exceptional terminal separator', () => {
  const { row, offsets } = example(2, 6, ['é'], '', ' ');
  expect(readWords(row, offsets).words[0]).toMatchObject({ start_byte: 1, end_byte: 3 });
  const last = example(2, 286, ['X']);
  expect(readWords(last.row, last.offsets).end_text).toBe('\ufd1d');
  for (const text of ['X\u00a0\ufd1d', 'X \ufd1c', 'X\ufc01 \ufd1d']) {
    expect(() => readWords({ ...last.row, aya_text: text }, { ...last.offsets, sha256: hash(text) })).toThrow(
      'marker',
    );
  }
});
test('fails on stale review, invalid UTF-8 cuts, detached marks, overlaps and missing bytes', () => {
  const { row, offsets } = example(1, 1, ['éۖ', 'AB']);
  expect(() => readWords({ ...row, aya_text: row.aya_text.normalize('NFD') }, offsets)).toThrow('digest');
  for (const ranges of [
    [],
    [
      [0, 1],
      [1, 4],
      [5, 7],
    ],
    [
      [0, 2],
      [2, 4],
      [5, 7],
    ],
    [
      [0, 6],
      [5, 7],
    ],
    [[5, 7]],
    [
      [0, 4],
      [5, 6],
    ],
    [
      [0, 4],
      [5, 8],
    ],
  ]) {
    expect(() => readWords(row, { ...offsets, ranges: ranges as [number, number][] })).toThrow();
  }
});

// Deliberately artificial distributions, including chapter lengths and navigation starts.
function synthetic() {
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
      const tokens = Array<string>(count).fill('X');
      if (n !== 1 && quarter !== metadata.at(-1)?.quarter) tokens[0] = '۞\u00a0X';
      const { row, offsets } = example(surah, n, tokens);
      rows.push({ ...row, id: i + 1, jozz: Math.ceil(quarter / 8), page: 1 + Math.floor((i * 604) / 6236) });
      boundaries.push(offsets);
      metadata.push({ surah, number: n, quarter, sajdah: 0 });
      counts.push(count);
    }
  }
  return { rows, boundaries, metadata, counts, chapters };
}
test('checks independent counts, keys, metadata, chapter headers and global ranges', () => {
  const input = synthetic();
  const { ayahs, words, surahs } = buildRows(input);
  expect(ayahs[7]).toMatchObject({ gid: 8, surah: 2, number: 1 });
  expect(ayahs.at(-1)).toMatchObject({ gid: 6236, surah: 114, number: 6 });
  expect(words.at(-1)).toMatchObject({ gid: 77429, ayah: 6236, position: 12 });
  expect(ayahs.at(-1)).toMatchObject({ first_word: 77418, last_word: 77429, hizb: 60 });
  expect(surahs.filter((s) => !s.basmala_in_header).map((s) => s.number)).toEqual([1, 9]);
  for (const i of [384, 986]) {
    input.rows[i]!.jozz--;
    expect(() => buildRows(input)).toThrow('juz start');
    input.rows[i]!.jozz++;
  }
  input.chapters[0]!.ayah_count++;
  expect(() => buildRows(input)).toThrow('chapter');
  input.chapters[0]!.ayah_count--;
  // Shift a signed start within the same juz’. Both quarters would still be in order.
  input.metadata[16]!.quarter--;
  expect(() => buildRows(input)).toThrow('quarter sign');
  input.metadata[16]!.quarter++;
  const first = input.metadata[0]!;
  for (const patch of [{ quarter: 2 }, { sajdah: 1 }, { number: 2 }]) {
    expect(() =>
      buildRows({ ...input, metadata: [{ ...first, ...patch } as Metadata, ...input.metadata.slice(1)] }),
    ).toThrow();
  }
  const extra = example(114, 6, Array(13).fill('X'));
  input.rows.at(-1)!.aya_text = extra.row.aya_text;
  input.boundaries[input.boundaries.length - 1] = extra.offsets;
  input.counts[input.counts.length - 1] = 13;
  expect(() => buildRows(input)).toThrow('totals');
  input.counts[0]!--;
  input.counts[1]!++;
  expect(() => buildRows(input)).toThrow('independent count');
});

test('accepts a file BOM and rejects malformed UTF-8 before JSON decoding', () => {
  expect(decodeRows(Buffer.from('\ufeff[]'))).toEqual([]);
  expect(() => decodeRows(Buffer.from([91, 34, 255, 34, 93]))).toThrow();
});

import { TextDecoder } from 'node:util';
import { createHash } from 'node:crypto';

// Build-time only. Each input must come from a separately reviewed, pinned file.
export type HafsRow = {
  id: number;
  sura_no: number;
  sura_name_ar: string;
  aya_no: number;
  page: number;
  jozz: number;
  aya_text: string;
};
type Key = { surah: number; number: number };
export type Boundaries = Key & {
  sha256: string;
  ranges: readonly (readonly [number, number])[];
};
export type Metadata = Key & { quarter: number; sajdah: 0 | 1 };
export type Chapter = {
  number: number;
  name_simple: string;
  revelation: 'makkah' | 'madinah';
  ayah_count: number;
};

function check(ok: unknown, key: string, field: string): asserts ok {
  if (!ok) throw new Error(`${key}: invalid ${field}`);
}

export function decodeRows(bytes: Uint8Array): HafsRow[] {
  const rows: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  check(Array.isArray(rows), 'corpus', 'JSON root');
  return rows;
}

export function readWords(row: HafsRow, offsets: Boundaries) {
  const { sura_no: surah, aya_no: number, aya_text: text } = row;
  const key = `${surah}:${number}`;
  check(offsets?.surah === surah && offsets.number === number, key, 'offset key');
  check(
    typeof text === 'string' &&
      !text.includes(String.fromCharCode(0)) &&
      !/[\uFFFD\uD800-\uDFFF]/u.test(text),
    key,
    'Unicode',
  );
  const bytes = Buffer.from(text);
  check(createHash('sha256').update(bytes).digest('hex') === offsets.sha256, key, 'ayah digest');
  const separator = surah === 2 && number === 286 ? ' ' : '\u00a0';
  const marker = text.slice(-1);
  check(
    number >= 1 &&
      number <= 286 &&
      marker.charCodeAt(0) === 0xfc00 + number - 1 &&
      text.at(-2) === separator &&
      !/[\ufc00-\ufd1d]/u.test(text.slice(0, -1)),
    key,
    'marker',
  );
  const bodyEnd = bytes.length - Buffer.byteLength(separator + marker);
  let cursor = 0;
  check(Array.isArray(offsets.ranges) && offsets.ranges.length > 0, key, 'ranges');
  const words = offsets.ranges.map(([start, end], i) => {
    check(
      Number.isSafeInteger(start) &&
        Number.isSafeInteger(end) &&
        cursor <= start &&
        start < end &&
        end <= bodyEnd,
      key,
      'range',
    );
    // A continuation byte cannot begin a slice. Adjacent words can have a zero-byte gap.
    check(
      [start, end].every((n) => (bytes[n]! & 0xc0) !== 0x80),
      key,
      'UTF-8 boundary',
    );
    check(/^ *$/u.test(bytes.toString('utf8', cursor, start)), key, 'gap');
    const word = bytes.toString('utf8', start, end);
    check(!/^[\s\p{M}]|\s$/u.test(word) && /\p{L}/u.test(word), key, 'word');
    cursor = end;
    return { position: i + 1, start_byte: start, end_byte: end, text: word };
  });
  check(cursor === bodyEnd, key, 'body coverage');
  return { words, end_text: marker };
}

export function buildRows(input: {
  rows: readonly HafsRow[];
  boundaries: readonly Boundaries[];
  metadata: readonly Metadata[];
  chapters: readonly Chapter[];
  // Independent per-ayah counts in gid order, never computed from the offsets.
  counts: readonly number[];
}) {
  const { rows, boundaries, metadata, chapters, counts } = input;
  check(
    chapters.length === 114 && [rows, boundaries, metadata, counts].every((a) => a.length === 6236),
    'corpus',
    'input counts',
  );
  const surahs = [];
  const ayahs = [];
  const words = [];
  let page = 0,
    juz = 0,
    quarter = 0;
  for (let surah = 1; surah <= 114; surah++) {
    const chapter = chapters[surah - 1];
    const first = ayahs.length + 1;
    const name = rows[first - 1]?.sura_name_ar;
    check(
      chapter?.number === surah &&
        typeof name === 'string' &&
        name.trim() &&
        typeof chapter.name_simple === 'string' &&
        chapter.name_simple.trim() &&
        ['makkah', 'madinah'].includes(chapter.revelation) &&
        Number.isInteger(chapter.ayah_count) &&
        chapter.ayah_count > 0 &&
        chapter.ayah_count <= 286 &&
        (surah !== 1 || chapter.ayah_count === 7) &&
        (surah !== 114 || chapter.ayah_count === 6),
      String(surah),
      'chapter',
    );
    for (let number = 1; number <= chapter.ayah_count; number++) {
      const i: number = ayahs.length;
      const row: HafsRow | undefined = rows[i];
      const meta: Metadata | undefined = metadata[i];
      const key = `${surah}:${number}`;
      check(
        row?.id === i + 1 &&
          row.sura_no === surah &&
          row.aya_no === number &&
          row.sura_name_ar === name &&
          meta?.surah === surah &&
          meta.number === number,
        key,
        'identity',
      );
      for (const [field, prev, next] of [
        ['page', page, row.page],
        ['juz', juz, row.jozz],
        ['quarter', quarter, meta.quarter],
      ] as const) {
        check(Number.isInteger(next) && next > 0 && (next === prev || next === prev + 1), key, field);
      }
      check(
        (row.jozz === 4 && juz !== 4) === (key === '3:92') &&
          (row.jozz === 11 && juz !== 11) === (key === '9:94'),
        key,
        'juz start',
      );
      check(Math.ceil(meta.quarter / 8) === row.jozz, key, 'quarter/juz');
      const { words: slices, end_text } = readWords(row, boundaries[i]!);
      // A printed sign must start a quarter. Chapter openings can omit the sign.
      const signed = row.aya_text.startsWith('\u06de\u00a0');
      check(
        !row.aya_text.slice(signed ? 2 : 0).includes('\u06de') &&
          (signed ? meta.quarter !== quarter : number === 1 || meta.quarter === quarter),
        key,
        'quarter sign',
      );
      check(slices.length === counts[i], key, 'independent count');
      check(meta.sajdah === Number(row.aya_text.includes('\u06e9')), key, 'sajdah');
      page = row.page;
      juz = row.jozz;
      quarter = meta.quarter;
      const firstWord: number = words.length + 1;
      for (const slice of slices) words.push({ gid: words.length + 1, ayah: i + 1, ...slice });
      ayahs.push({
        gid: i + 1,
        surah,
        number,
        page,
        juz,
        hizb: Math.ceil(quarter / 4),
        quarter,
        sajdah: meta.sajdah,
        first_word: firstWord,
        last_word: words.length,
        aya_text: row.aya_text,
        end_text,
      });
    }
    surahs.push({
      number: surah,
      name_ar: name,
      name_simple: chapter.name_simple,
      revelation: chapter.revelation,
      ayah_count: chapter.ayah_count,
      first_ayah: first,
      last_ayah: ayahs.length,
      basmala_in_header: Number(surah !== 1 && surah !== 9),
    });
  }
  check(
    page === 604 && juz === 30 && quarter === 240 && ayahs.length === 6236 && words.length === 77429,
    'corpus',
    'totals',
  );
  return { surahs, ayahs, words };
}

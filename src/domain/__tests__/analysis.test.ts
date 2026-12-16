import * as fc from 'fast-check';
import { diff } from '../diff';
import { ranges, type Ayah, type Shortcut } from '../ranges';
import { comparison, trend } from '../trend';
import { mapTiles, mapWindow } from '../weakMap';
import { tint, weakness } from '../weakness';

const span = (startWord: number, endWord = startWord) => ({ startWord, endWord });
const hit = { ...span(1, 2), marks: [span(1, 2), span(1)] };
const clean = { ...hit, marks: [] };

test('a half-life is three clean coverings, regardless of skipped rounds', () => {
  const skipped = { ...span(2), marks: [] };
  expect([...weakness(span(1, 2), [skipped, skipped, skipped, hit])]).toEqual([
    [1, 1],
    [2, 0.5],
  ]);
  expect(weakness(span(1), [hit, clean, clean, hit]).get(1)).toBe(1.5);
  expect([0, 0.5, 0.74999, 0.75, 1, 1.49999, 1.5, 4].map(tint)).toEqual([0, 1, 1, 2, 2, 2, 3, 3]);
  expect(() => weakness(span(0), [])).toThrow();
});

const word = fc.integer({ min: 1, max: 15 });
const interval = fc.tuple(word, word).map(([a, b]) => span(Math.min(a, b), Math.max(a, b)));
test('clipped overlapping hits match independent per-word sums, monotonic and bounded', () => {
  fc.assert(
    fc.property(
      interval,
      fc.array(fc.record({ range: interval, marks: fc.array(interval) })),
      (window, rows) => {
        const history = rows.map(({ range, marks }) => ({ ...range, marks }));
        const scores = weakness(window, history);
        const more = weakness(
          window,
          history.map((r) => ({ ...r, marks: [...r.marks, window] })),
        );
        for (let i = 1; i <= 15; i++) {
          const covers = (s: ReturnType<typeof span>) => s.startWord <= i && i <= s.endWord;
          const rounds = covers(window) ? history.filter(covers) : [];
          const expected = rounds.reduce((sum, r, n) => sum + (r.marks.some(covers) ? 2 ** (-n / 3) : 0), 0);
          const actual = scores.get(i) ?? 0;
          expect(actual).toBeCloseTo(expected, 12);
          expect(actual).toBeLessThanOrEqual(more.get(i) ?? 0);
          expect(more.get(i) ?? 0).toBeCloseTo((1 - 2 ** (-rounds.length / 3)) / (1 - 2 ** (-1 / 3)), 12);
        }
      },
    ),
  );
});

test('compare against the preceding attempt, counting marks, including hidden types', () => {
  const points = trend(
    [['forgot', 'forgot', 'vowel'] as const, [] as const, ['skipped'] as const].map((types, i) => ({
      id: String(i),
      startedAt: i,
      activeMs: 10 * i,
      marks: types.map((type) => ({ type })),
    })),
  );
  expect(comparison(points, '0')?.delta).toBeNull();
  expect(comparison(points, '1')?.delta).toMatchObject({
    total: -3,
    activeMs: 10,
    byType: { forgot: -2, vowel: -1, skipped: 0 },
  });
  expect(comparison(points, '2')?.delta?.total).toBe(1);
  expect(comparison(points, '3')).toBeUndefined();
});

// Artificial partitions deliberately unrelated to real addresses.
const rows: Ayah[] = Array.from({ length: 6236 }, (_, i) => ({
  gid: i + 1,
  surah: 1 + Math.floor(i / 55),
  number: 1 + (i % 55),
  page: 1 + Math.floor((i * 604) / 6236),
  juz: 1 + Math.floor((i * 30) / 6236),
  hizb: 1 + Math.floor((i * 60) / 6236),
  quarter: 1 + Math.floor((i * 240) / 6236),
  startWord: 1 + Math.floor((i * 77429) / 6236),
  endWord: Math.floor(((i + 1) * 77429) / 6236),
}));
const index = ranges(rows);
test('inclusive free ranges cross chapters and reject impossible endpoints', () => {
  expect(index.free({ surah: 1, number: 55 }, { surah: 2, number: 1 })).toMatchObject({
    startAyah: 55,
    endAyah: 56,
  });
  expect(index.range(1, 6236)).toMatchObject({ startWord: 1, endWord: 77429, wordCount: 77429 });
  expect(index.range(1, 1)).toMatchObject({ wordCount: 12, estimatedSeconds: 9 });
  for (const n of [0, 6237, NaN, 1.5]) expect(() => index.range(n, n)).toThrow();
  expect(() => index.range(2, 1)).toThrow();
  expect(() => index.gid({ surah: 1, number: 56 })).toThrow();
  expect(() => index.shortcut('page', 605)).toThrow();
  expect(() => ranges(rows.slice(1))).toThrow();
  expect(() => ranges([]).ayah(1)).toThrow();
});
test('every shortcut returns precisely the contiguous group around an arbitrary gid', () => {
  fc.assert(
    fc.property(fc.integer({ min: 1, max: 6236 }), (gid) => {
      const row = index.ayah(gid);
      expect(index.gid(row)).toBe(gid);
      for (const key of ['surah', 'page', 'juz', 'hizb', 'quarter'] as Shortcut[]) {
        const group = index.shortcut(key, row[key]);
        expect(group.startAyah).toBeLessThanOrEqual(gid);
        expect(group.endAyah).toBeGreaterThanOrEqual(gid);
        expect(rows[group.startAyah - 2]?.[key]).not.toBe(row[key]);
        expect(rows[group.endAyah]?.[key]).not.toBe(row[key]);
        expect(group.wordCount).toBe(
          rows.filter((r) => r[key] === row[key]).reduce((n, r) => n + r.endWord - r.startWord + 1, 0),
        );
      }
    }),
  );
});

const tokens = fc.array(fc.constantFrom('a', 'b', 'a b', 'c', '🟢'), { maxLength: 8 });
test('symmetric highlights partition tokens around a longest common subsequence', () => {
  fc.assert(
    fc.property(tokens, tokens, (a, b) => {
      const { a: x, b: y, common } = diff(a, b);
      expect(diff(a, a)).toEqual({ a: [], b: [], common: a.length });
      expect(diff(b, a)).toEqual({ a: y, b: x, common });
      expect(x.length + common).toBe(a.length);
      expect(y.length + common).toBe(b.length);
      expect(a.filter((_, i) => !x.includes(i))).toEqual(b.filter((_, i) => !y.includes(i)));
      // Exhaustive subsequence oracle for short inputs.
      let best = 0;
      for (let mask = 0; mask < 2 ** a.length; mask++) {
        const candidate = a.filter((_, i) => mask & (1 << i));
        let matched = 0;
        for (const token of b) if (token === candidate[matched]) matched++;
        if (matched === candidate.length) best = Math.max(best, matched);
      }
      expect(common).toBe(best);
    }),
  );
});
test('comparison only folds synthetic annotations and retains exact word bytes', () => {
  const original = Object.freeze([' x\u064e ', 'e\u0301', 'a b', '🟢']);
  const bytes = original.map((s) => Buffer.from(s));
  expect(diff(original, ['x', 'é', 'a', 'b', '🟢'])).toEqual({ a: [1, 2], b: [1, 2, 3], common: 2 });
  expect(original.map((s) => Buffer.from(s))).toEqual(bytes);
});

test('reversing two attempts negates each comparison', () => {
  const attempt = fc.record({
    activeMs: fc.nat(),
    marks: fc.array(fc.record({ type: fc.constantFrom('forgot' as const, 'vowel' as const) })),
  });
  fc.assert(
    fc.property(attempt, attempt, (a, b) => {
      function delta(first: typeof a, last: typeof b) {
        return comparison(
          trend([
            { ...first, id: 'a', startedAt: 1 },
            { ...last, id: 'b', startedAt: 2 },
          ]),
          'b',
        )!.delta!;
      }
      const forward = delta(a, b),
        backward = delta(b, a);
      expect(forward.total + backward.total).toBe(0);
      expect(forward.activeMs + backward.activeMs).toBe(0);
      expect(forward.byType.vowel + backward.byType.vowel).toBe(0);
      expect(forward.byType.vowel + forward.byType.forgot).toBe(forward.total);
    }),
  );
});

test('weak tiles partition only the selected intersection, counting each covered ayah once', () => {
  const last = mapWindow(rows, [30, 114, 604])!;
  expect(mapTiles(last, new Map(), [{ startAyah: 1, endAyah: 1 }]).every((t) => !t.covered)).toBe(true);
  expect(mapWindow(rows, [1, 114])).toBeUndefined();
  expect(mapWindow(rows, [1, 1, 1, 1])).toBeUndefined();
  fc.assert(
    fc.property(fc.integer({ min: 0, max: rows.length - 1 }), fc.integer({ min: 0, max: 3 }), (i, depth) => {
      const row = rows[i]!;
      const path = [row.juz, row.surah, row.page].slice(0, depth);
      const window = mapWindow(rows, path)!;
      const expected = rows.filter(
        (r) =>
          (depth < 1 || r.juz === row.juz) &&
          (depth < 2 || r.surah === row.surah) &&
          (depth < 3 || r.page === row.page),
      );
      expect(window.startAyah).toBe(expected[0]!.gid);
      expect(window.endAyah).toBe(expected.at(-1)!.gid);
      const rounds = [
        { startAyah: row.gid, endAyah: row.gid + 1 },
        { startAyah: Math.max(1, row.gid - 1), endAyah: row.gid },
      ];
      const tiles = mapTiles(window, new Map([[row.endWord, 1.5]]), rounds);
      expect(tiles.reduce((n, t) => n + t.total, 0)).toBe(expected.length);
      expect(tiles.reduce((n, t) => n + t.covered, 0)).toBe(
        expected.filter((r) => Math.abs(r.gid - row.gid) <= 1).length,
      );
      expect(tiles.filter((t) => t.level)).toEqual([
        expect.objectContaining({ id: window.unit ? row[window.unit] : row.gid, level: 3 }),
      ]);
    }),
  );
});

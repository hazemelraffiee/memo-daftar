import { inspect, mapGroups, plainText } from '../curated';
import { evaluate, score, similar, skeleton } from '../similarity';

function fixture() {
  const info = { id: 1, surah_id: 1, number: 1 };
  const range = { info, ayah_ids: [1, 2], ayah_to_number: 2 };
  const start = { info, ayah_ids: [1], ayah_to_number: null };
  return [
    {
      surah: 1,
      ayah: 1,
      similar: [
        { notes: ' A &amp; B<br> C', ayahs: [range, start] },
        { notes: 'A & B\nC', ayahs: [start, range] },
      ],
    },
  ];
}
test('formats notes, deduplicates by note and sorted set, checks even interior references', () => {
  expect(plainText('<p>A&nbsp; B</p><p>C<script>bad</script></p>')).toBe('A B\nC');
  expect(() => plainText('<img src="x">')).toThrow('empty');
  const candidate = inspect(fixture());
  const rows = [
    { gid: 1, surah: 1, number: 1 },
    { gid: 2, surah: 1, number: 2 },
  ];
  expect(mapGroups(candidate, rows)).toEqual([{ id: 1, note: 'A & B\nC', ids: [1, 2] }]);
  rows[1]!.number++;
  expect(() => mapGroups(candidate, rows)).toThrow('mapping');
});
test('rejects skipped IDs, wrong ends, missing owners and inconsistent keys', () => {
  const data = fixture();
  const entry = data[0]!.similar[0]!;
  const ref = entry.ayahs[0]!;
  ref.ayah_ids[1] = 3;
  expect(() => inspect(data)).toThrow('reference');
  ref.ayah_ids[1] = 2;
  ref.ayah_to_number = 3;
  expect(() => inspect(data)).toThrow('range end');
  ref.ayah_to_number = 2;
  data[0]!.ayah = 3;
  expect(() => inspect(data)).toThrow('heading');
  data[0]!.ayah = 1;
  entry.ayahs[1]!.info = { id: 2, surah_id: 1, number: 1 };
  entry.ayahs[1]!.ayah_ids = [2];
  expect(() => inspect(data)).toThrow('conflicting');
});
test('skeleton preserves internal spaces and LCS accounts for order and multiplicity', () => {
  expect(skeleton('۞\u00a0أَـٱ ىئةؤ۩')).toBe('اا ييهو');
  expect(score(['x', 'x', 'y'], ['y', 'x', 'x'])).toBe(2 / 3);
});
test('short bigrams, long trigrams, inclusive cutoff, adjacent repetitions and recall', () => {
  const a = ['a', 'b', 'c', 'd', 'e'];
  const b = ['a', 'b', 'c', 'x', 'z'];
  const pairs = similar([a, b, a, ['x', 'y'], ['x', 'y'], ['x', 'y', 'q', 'p']], 0.6);
  expect(pairs).toEqual([
    { a: 1, b: 2, score: 0.6 },
    { a: 1, b: 3, score: 1 },
    { a: 2, b: 3, score: 0.6 },
    { a: 4, b: 5, score: 1 },
  ]);
  expect(evaluate([{ ids: [1, 2, 3] }, { ids: [1, 2] }], pairs)[2]).toMatchObject({ hits: 1, possible: 3 });
});

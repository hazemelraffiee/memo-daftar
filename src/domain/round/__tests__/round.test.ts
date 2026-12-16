import * as fc from 'fast-check';
import { MISTAKE_TYPE_IDS } from '../../mistakeTypes';
import { marksAt, reduceRound, selected, type Action, type State } from '..';

const initial: State = {
  round: {
    id: 'r',
    profileId: 'a',
    passageId: 'p',
    status: 'active',
    startedAt: 10,
    endedAt: null,
    activeMs: 0,
    revealedStartAyah: 2,
    revealedEndAyah: 6235,
    quranDataVersion: 'synthetic',
  },
  runningSince: 10,
  selection: null,
  marks: [],
  history: [],
  cursor: 0,
  editing: false,
};
const tap = (word: number): Action => ({ kind: 'tap', word, visible: { startWord: 2, endWord: 12 } });
const toggle = (id: string): Action => ({
  kind: 'toggle',
  type: 'forgot',
  snapshot: { id, version: 'synthetic', slices: [' x '] },
});
const step = (s: State, a: Action) => reduceRound(s, a, 10);

it('normalizes either direction, toggles exact matches and reverses every edit', () => {
  const word = fc.integer({ min: 2, max: 6 });
  fc.assert(
    fc.property(
      fc.array(fc.tuple(word, word, fc.constantFrom(...MISTAKE_TYPE_IDS)), { minLength: 1, maxLength: 22 }),
      (ops) => {
        let s = initial;
        const keys = new Set<string>();
        for (const [i, [a, b, type]] of ops.entries()) {
          const before = s;
          s = step(s, tap(a));
          if (a !== b) s = step(s, tap(b));
          const startWord = Math.min(a, b),
            endWord = Math.max(a, b);
          expect(selected(s)).toEqual({ startWord, endWord });
          const key = [type, startWord, endWord].join('/');
          if (!keys.delete(key)) keys.add(key);
          s = step(s, {
            kind: 'toggle',
            type,
            snapshot: { id: String(i), version: 'synthetic', slices: ['x'] },
          });
          expect(s.selection).toBeNull();
          expect(s.marks).toHaveLength(keys.size);
          expect(new Set(s.marks.map((m) => [m.type, m.startWord, m.endWord].join('/')))).toEqual(keys);
          const undone = step(s, { kind: 'undo' });
          expect(undone.marks).toEqual(before.marks);
          expect(step(undone, { kind: 'redo' })).toEqual(s);
        }
      },
    ),
  );
});

it('lists overlapping marks and branches after undo without mutating earlier states', () => {
  const first = [tap(4), tap(2), toggle('a')].reduce(step, initial);
  const both = [tap(3), toggle('b')].reduce(step, first);
  expect(marksAt(both, 3)).toEqual(both.marks);
  expect(marksAt(both, 2)).toEqual(first.marks);
  const removed = step(both, { kind: 'remove', id: 'a' });
  expect(step(removed, { kind: 'undo' }).marks).toEqual(both.marks);
  const other = step(step(removed, { kind: 'undo' }), { kind: 'remove', id: 'b' });
  expect(step(other, { kind: 'redo' })).toBe(other);
  expect(other.marks).toEqual(first.marks);
  expect(removed.marks[0]?.id).toBe('b');
  expect([tap(4), tap(4), toggle('c'), { kind: 'undo' } as const].reduce(step, initial).marks).toEqual([]);
});

it('checks bounds, links, snapshots and operation targets', () => {
  const s = step(initial, tap(4));
  const added = step(s, toggle('a'));
  expect(() => step(s, tap(1))).toThrow(/outside/);
  expect(() => step(s, { kind: 'toggle', type: 'forgot' })).toThrow(/Invalid/);
  expect(() => step(added, { kind: 'remove', id: 'b' })).toThrow(/Unknown/);
  expect(() => step(added, { kind: 'link', id: 'a', ayah: 1 })).toThrow(/Invalid/);
  expect(() => step(step(added, tap(3)), toggle('a'))).toThrow(/Duplicate/);
  expect(() => reduceRound(s, { kind: 'tick' }, NaN)).toThrow(/time/);
  expect(step(s, { kind: 'clear' }).selection).toBeNull();
  const expanded = (
    [{ kind: 'previous' }, { kind: 'previous' }, { kind: 'next' }, { kind: 'next' }] as const
  ).reduce(step, s);
  expect(expanded.round).toMatchObject({ revealedStartAyah: 1, revealedEndAyah: 6236 });
});

it('counts foreground intervals once, excludes review and editing, and ignores backward ticks', () => {
  let s = initial;
  for (const [kind, now] of [
    ['tick', 30],
    ['tick', 20],
    ['background', 40],
    ['background', 80],
    ['foreground', 90],
    ['foreground', 100],
    ['finish', 110],
    ['edit', 120],
    ['review', 130],
    ['resume', 200],
    ['finish', 210],
  ] as const)
    s = reduceRound(s, { kind }, now);
  expect(s.round).toMatchObject({ activeMs: 60, endedAt: 210, status: 'done' });
  expect(() => step(s, tap(3))).toThrow(/read-only/);
});

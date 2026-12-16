import type { Span } from './round';

export const HALF_LIFE = 3;
export function tint(score: number) {
  if (score >= 1.5) return 3;
  if (score >= 0.75) return 2;
  return score > 0 ? 1 : 0;
}

export interface Coverage extends Span {
  marks: readonly Span[];
}

// Finished rounds, newest first. Absent words have score zero.
// A Fenwick tree over range differences counts newer covering rounds
// at each hit without visiting all clean words in every round.
export function weakness(window: Span, rounds: readonly Coverage[]) {
  if (
    !Number.isInteger(window.startWord) ||
    !Number.isInteger(window.endWord) ||
    window.startWord < 1 ||
    window.endWord > 77429 ||
    window.startWord > window.endWord
  )
    throw new Error('Invalid window');
  const scores = new Map<number, number>();
  const tree = new Int32Array(window.endWord - window.startWord + 2);
  function add(word: number, delta: number) {
    for (let i = word - window.startWord + 1; i < tree.length; i += i & -i) tree[i] = tree[i]! + delta;
  }
  function age(word: number) {
    let count = 0;
    for (let i = word - window.startWord + 1; i > 0; i -= i & -i) count += tree[i]!;
    return count;
  }

  for (const round of rounds) {
    const start = Math.max(window.startWord, round.startWord);
    const end = Math.min(window.endWord, round.endWord);
    if (start > end) continue;
    let next = start;
    for (const mark of [...round.marks].sort((a, b) => a.startWord - b.startWord)) {
      next = Math.max(next, mark.startWord);
      for (; next <= Math.min(end, mark.endWord); next++) {
        scores.set(next, (scores.get(next) ?? 0) + 0.5 ** (age(next) / HALF_LIFE));
      }
    }
    add(start, 1);
    add(end + 1, -1);
  }
  return scores;
}

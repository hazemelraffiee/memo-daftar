import { skeleton } from './skeleton';

// Zero-based indexes into the original, already segmented word arrays.
// Canonical orientation makes even ambiguous LCS alignments symmetric.
export function diff(a: readonly string[], b: readonly string[]) {
  const first = a.map(skeleton),
    second = b.map(skeleton);
  const swap = JSON.stringify(first) > JSON.stringify(second);
  const [x, y] = swap ? [second, first] : [first, second];
  const lengths = Array.from({ length: x.length + 1 }, () => new Uint32Array(y.length + 1));
  for (let i = 1; i <= x.length; i++) {
    const row = lengths[i]!,
      above = lengths[i - 1]!;
    for (let j = 1; j <= y.length; j++) {
      row[j] = x[i - 1] === y[j - 1] ? above[j - 1]! + 1 : Math.max(above[j]!, row[j - 1]!);
    }
  }
  let i = x.length,
    j = y.length;
  const removed: number[] = [],
    added: number[] = [];
  while (i || j) {
    if (i && j && x[i - 1] === y[j - 1]) {
      i--;
      j--;
    } else if (!j || (i && lengths[i - 1]![j]! >= lengths[i]![j - 1]!)) removed.push(--i);
    else added.push(--j);
  }
  removed.reverse();
  added.reverse();
  return { a: swap ? added : removed, b: swap ? removed : added, common: lengths[x.length]![y.length]! };
}

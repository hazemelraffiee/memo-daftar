// Comparison only. Never return these strings to the display layer.
export function skeleton(word: string) {
  return word
    .replace(/[\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/gu, '')
    .replace(/[ٱأإآ]/gu, 'ا')
    .replace(/[ىئ]/gu, 'ي')
    .replace(/ؤ/gu, 'و')
    .replace(/ة/gu, 'ه')
    .trim();
}

export function score(a: string[], b: string[]) {
  const row = new Uint32Array(b.length + 1);
  for (const token of a) {
    let diagonal = 0;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j]!;
      row[j] = token === b[j - 1] ? diagonal + 1 : Math.max(above, row[j - 1]!);
      diagonal = above;
    }
  }
  return row[b.length]! / Math.max(a.length, b.length, 1);
}

export function similar(sequences: string[][], threshold: number) {
  const index = new Map<string, number[]>();
  const pairs = [];
  for (const [i, tokens] of sequences.entries()) {
    const candidates = new Set<number>();
    const n = tokens.length < 4 ? 2 : 3;
    const grams = new Set<string>();
    for (let j = n; j <= tokens.length; j++) grams.add(JSON.stringify(tokens.slice(j - n, j)));
    for (const gram of grams) {
      const ids = index.get(gram) ?? [];
      for (const id of ids) candidates.add(id);
      ids.push(i);
      index.set(gram, ids);
    }
    for (const id of candidates) {
      const value = score(sequences[id]!, tokens);
      if (value >= threshold) pairs.push({ a: id + 1, b: i + 1, score: value });
    }
  }
  return pairs.sort((x, y) => x.a - y.a || x.b - y.b);
}

export function evaluate(groups: { ids: number[] }[], pairs: ReturnType<typeof similar>) {
  const expected = new Set<string>();
  for (const { ids } of groups)
    for (const a of ids) for (const b of ids) if (a < b) expected.add(a + ',' + b);
  return [0.5, 0.6, 0.7].map((threshold) => {
    const kept = pairs.filter((p) => p.score >= threshold);
    const hits = kept.filter(({ a, b }) => expected.has(a + ',' + b)).length;
    return {
      threshold,
      kept: kept.length,
      hits,
      possible: expected.size,
      recall: expected.size ? hits / expected.size : null,
    };
  });
}

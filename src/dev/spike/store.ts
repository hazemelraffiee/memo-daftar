// P0 rendering spike: a tiny external store with per-ayah versions, so a tap re-renders
// only the ayat it touches. Throwaway code; the real round reducer is built in P2.
import type { MistakeTypeId } from '@/domain/mistakeTypes';

import fixture from './fixture.json';

export interface SpikeAyah {
  key: string;
  page: number;
  words: string[];
  end: string;
  /** Global index (within the fixture) of the first word. */
  first: number;
}

export const AYAT: SpikeAyah[] = (() => {
  let first = 0;
  return fixture.ayat.map((a) => {
    const ayah = { key: a.k, page: a.p, words: a.w, end: a.e, first };
    first += a.w.length;
    return ayah;
  });
})();
export const WORD_COUNT = fixture.wordCount;
export const JUZ = fixture.juz;

const wordToAyah = new Int32Array(WORD_COUNT);
AYAT.forEach((a, i) => a.words.forEach((_, j) => (wordToAyah[a.first + j] = i)));

type Listener = () => void;
const listeners = new Map<number, Set<Listener>>();
const versions = new Int32Array(AYAT.length);
const globalListeners = new Set<Listener>();

let selection: [number, number] | null = null;
const marks = new Map<number, MistakeTypeId[]>();

// latency probes
interface Pending {
  kind: 'select' | 'mark';
  t0: number;
}
let pending: Pending | null = null;
export const samples: Record<Pending['kind'], number[]> = { select: [], mark: [] };

function bump(fromWord: number, toWord: number) {
  const a0 = wordToAyah[fromWord] ?? 0;
  const a1 = wordToAyah[toWord] ?? a0;
  for (let i = Math.min(a0, a1); i <= Math.max(a0, a1); i++) {
    versions[i] = (versions[i] ?? 0) + 1;
    listeners.get(i)?.forEach((l) => l());
  }
}
function emitGlobal() {
  globalListeners.forEach((l) => l());
}

export function subscribeAyah(i: number, l: Listener): () => void {
  let set = listeners.get(i);
  if (!set) listeners.set(i, (set = new Set()));
  set.add(l);
  return () => set.delete(l);
}
export const ayahVersion = (i: number) => versions[i] ?? 0;
export function subscribeGlobal(l: Listener): () => void {
  globalListeners.add(l);
  return () => globalListeners.delete(l);
}

export const isSelected = (w: number) => !!selection && w >= selection[0] && w <= selection[1];
export const marksOf = (w: number): readonly MistakeTypeId[] | undefined => marks.get(w);

export function tapWord(w: number) {
  pending = { kind: 'select', t0: performance.now() };
  const old = selection;
  if (!old) selection = [w, w];
  else if (old[0] === old[1] && old[0] === w) selection = null;
  else if (old[0] === old[1]) selection = [Math.min(old[0], w), Math.max(old[0], w)];
  else selection = [w, w];
  if (old) bump(old[0], old[1]);
  if (selection) bump(selection[0], selection[1]);
}

export function addMark(type: MistakeTypeId) {
  if (!selection) return;
  pending = { kind: 'mark', t0: performance.now() };
  const [s, e] = selection;
  for (let w = s; w <= e; w++) {
    const cur = marks.get(w) ?? [];
    marks.set(w, cur.includes(type) ? cur.filter((x) => x !== type) : [...cur, type]);
  }
  selection = null;
  bump(s, e);
}

export function reset() {
  selection = null;
  marks.clear();
  samples.select = [];
  samples.mark = [];
  versions.forEach((_, i) => (versions[i] = (versions[i] ?? 0) + 1));
  listeners.forEach((set) => set.forEach((l) => l()));
  emitGlobal();
}

/** Called by an ayah after it committed a new version: time to the next frame. */
export function onAyahCommitted() {
  const p = pending;
  if (!p) return;
  pending = null;
  requestAnimationFrame(() => {
    samples[p.kind].push(performance.now() - p.t0);
    emitGlobal();
  });
}

export function summarize(xs: number[]) {
  if (!xs.length) return { n: 0, p50: '-', p95: '-', max: '-' };
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => (s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0).toFixed(0);
  return { n: s.length, p50: q(0.5), p95: q(0.95), max: (s.at(-1) ?? 0).toFixed(0) };
}

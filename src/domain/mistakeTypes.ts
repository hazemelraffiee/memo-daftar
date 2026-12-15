// The 7 fixed mistake types (D-09, BRIEF §4.4). Ids are stable strings stored in user.db:
// never rename, renumber or reuse one. Array order = display order.
// Colors: Okabe–Ito palette (designed for color-vision deficiency); every type also has a
// distinct badge glyph so meaning never relies on color alone. Final palette check in P3.

export const MISTAKE_TYPE_IDS = [
  'forgot',
  'wrong_word',
  'skipped',
  'vowel',
  'tajweed',
  'hesitation',
  'mutashabih',
] as const;

export type MistakeTypeId = (typeof MISTAKE_TYPE_IDS)[number];

export interface MistakeTypeStyle {
  /** Okabe–Ito base color (badges, legend). */
  color: string;
  /** Badge glyph (shape), distinct per type. */
  glyph: string;
}

export const MISTAKE_TYPES: Readonly<Record<MistakeTypeId, MistakeTypeStyle>> = {
  forgot: { color: '#D55E00', glyph: '●' },
  wrong_word: { color: '#0072B2', glyph: '■' },
  skipped: { color: '#CC79A7', glyph: '▲' },
  vowel: { color: '#009E73', glyph: '◆' },
  tajweed: { color: '#56B4E9', glyph: '★' },
  hesitation: { color: '#E69F00', glyph: '≈' },
  mutashabih: { color: '#7A5195', glyph: '⇄' },
};

export function isMistakeTypeId(value: unknown): value is MistakeTypeId {
  return typeof value === 'string' && (MISTAKE_TYPE_IDS as readonly string[]).includes(value);
}

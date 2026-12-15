import { isMistakeTypeId, MISTAKE_TYPE_IDS, MISTAKE_TYPES } from '../mistakeTypes';

describe('mistake types', () => {
  it('keeps the stable ids in display order (never rename or reorder)', () => {
    expect(MISTAKE_TYPE_IDS).toEqual([
      'forgot',
      'wrong_word',
      'skipped',
      'vowel',
      'tajweed',
      'hesitation',
      'mutashabih',
    ]);
  });

  it('gives every type a distinct color and a distinct glyph', () => {
    const styles = MISTAKE_TYPE_IDS.map((id) => MISTAKE_TYPES[id]);
    expect(new Set(styles.map((s) => s.color.toLowerCase())).size).toBe(7);
    expect(new Set(styles.map((s) => s.glyph)).size).toBe(7);
  });

  it('recognises ids', () => {
    expect(isMistakeTypeId('tajweed')).toBe(true);
    expect(isMistakeTypeId('notes')).toBe(false);
  });
});

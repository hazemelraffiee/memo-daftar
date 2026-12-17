import { palettes, markTint } from '../../../src/theme/tokens';
import { MISTAKE_TYPES, MISTAKE_TYPE_IDS } from '../../../src/domain/mistakeTypes';
import { audit } from '../audit';
import { contrast, over, simulate } from '../math';

it('composites encoded RGB before linearizing and rejects unflattened colors', () => {
  expect(over('#ffffff80', '#000000')).toBe('#808080');
  expect(over('#ffffff80', '#000000', 0.5)).toBe('#404040');
  expect(over('#ffffff00', '#123456')).toBe('#123456');
  expect(markTint('#123456')).toBe('#1234564d');
  expect(contrast('#ffffff', '#000000')).toBe(21);
  expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.47809, 4);
  expect(() => contrast('#ff000080', '#ffffff')).toThrow();
});
it('uses linear RGB for the transform and clips out-of-gamut channels', () => {
  const [r, g, b] = simulate('#ff0000', 'protanopia');
  expect(r).toBeCloseTo(108.8, 0);
  expect(g).toBeCloseTo(95, 0);
  expect(b).toEqual(0);
  expect(simulate('#ff0000', 'tritanopia')[0]).toBeCloseTo(255);
});
it('retains the non-color key in display order', () => {
  expect(MISTAKE_TYPE_IDS.map((id) => MISTAKE_TYPES[id].glyph).join('')).toBe('●■▲◆★≈⇄');
});
it.each(['light', 'dark'] as const)('checks every %s combination without rounding ratios', (theme) => {
  const { checks, pairs } = audit(palettes[theme]);
  expect(checks.filter((c) => c.ratio < c.minimum)).toEqual([]);
  expect(checks.filter((c) => c.name.includes(' badge on '))).toHaveLength(49);
  expect(new Set(pairs.map((p) => [p.context, p.mode, p.a, p.b].join('/'))).size).toBe(3 * 3 * 21);
  expect(pairs.every((p) => Number.isFinite(p.distance))).toBe(true);
});
it('catches the original dark weak fill, low-contrast glyphs and outlines', () => {
  const p = palettes.dark;
  const { checks } = audit({
    ...p,
    weakTint: [p.weakTint[0], p.weakTint[1], '#F2B70580'],
    markInk: { ...p.markInk, mutashabih: MISTAKE_TYPES.mutashabih.color },
    textMuted: p.border,
  });
  expect(checks.filter((c) => c.ratio < c.minimum).map((c) => c.name)).toEqual(
    expect.arrayContaining([
      'weak 3 / opacity 1',
      'mutashabih review and idle control',
      'input and swatch outline',
    ]),
  );
});

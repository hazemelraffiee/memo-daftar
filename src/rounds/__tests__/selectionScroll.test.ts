import { shouldAlignSelection } from '../selectionScroll';

it('keeps the scroll position near the end of an oversized ayah when the panel opens', () => {
  expect(shouldAlignSelection(100, 1200, 950, 500)).toBe(false);
  expect(shouldAlignSelection(100, 1200, 950, 300)).toBe(false);
});

it('brings an offscreen selection back on restart, including oversized blocks', () => {
  expect(shouldAlignSelection(400, 900, 0, 400)).toBe(true);
  expect(shouldAlignSelection(0, 900, 900, 400)).toBe(true);
});

it('aligns partially hidden blocks that fit and leaves fully visible blocks alone', () => {
  expect(shouldAlignSelection(50, 200, 100, 400)).toBe(true);
  expect(shouldAlignSelection(350, 200, 100, 400)).toBe(true);
  expect(shouldAlignSelection(100, 400, 100, 400)).toBe(false);
  expect(shouldAlignSelection(100, 400, 0, 0)).toBe(false);
});

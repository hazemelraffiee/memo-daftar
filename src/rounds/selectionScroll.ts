// A block can span several screens with individual word targets. Its top
// is a poor proxy for the tapped word, so keep the reader's place in it.
export function shouldAlignSelection(top: number, height: number, offset: number, viewport: number) {
  if (viewport <= 0 || height <= 0) return false;
  const bottom = top + height;
  const limit = offset + viewport;
  if (height > viewport) return bottom <= offset || top >= limit;
  return top < offset || bottom > limit;
}

import { MISTAKE_TYPES, MISTAKE_TYPE_IDS as ids, type MistakeTypeId } from '../../src/domain/mistakeTypes';
import { profileCheck, profileColors } from '../../src/theme/profileColors';
import { type Palette, markTint, pressedOpacity } from '../../src/theme/tokens';
import { contrast, over, simulate, simulations } from './math';

export function audit(p: Palette) {
  const checks: { name: string; fg: string; bg: string; ratio: number; minimum: number }[] = [];
  const check = (name: string, fg: string, bg: string, minimum = 4.5) => {
    checks.push({ name, fg, bg, ratio: contrast(fg, bg), minimum });
  };
  const page = p.background;
  for (const name of ['background', 'surface', 'surfaceAlt'] as const) {
    const base = p[name];
    for (const ink of ['text', 'textMuted', 'primary'] as const) check(`${name} / ${ink}`, p[ink], base);
    for (const opacity of [1, pressedOpacity]) {
      // Apply group opacity to the foreground and fill independently over the parent.
      const paint = (color: string) => over(color, base, opacity);
      const state = `${name} / opacity ${opacity}`;
      check(state + ' primary label', paint(p.onPrimary), paint(p.primary));
      check(state + ' primary fill', paint(p.primary), base, 3);
      check(state + ' secondary label', paint(p.text), paint(p.surface));
      check(state + ' outline', paint(p.textMuted), base, 3);
      check(state + ' outline inside', paint(p.textMuted), paint(p.surface), 3);
      check(state + ' delete outline', paint(p.danger), base, 3);
      check(state + ' marker', paint(p.text), paint(p.surfaceAlt));
    }
  }
  check('input and swatch outline', p.textMuted, page, 3);
  check('input focus', p.primary, page, 3);
  check('selected swatch ring', p.text, page, 3);
  check('switch off track', p.textMuted, page, 3);
  check('switch on track', p.primary, page, 3);
  check('switch off thumb', page, p.textMuted, 3);
  check('switch on thumb', p.onPrimary, p.primary, 3);
  for (const [name, color] of Object.entries(profileColors))
    check('profile check ' + name, profileCheck, color);
  check('comparison difference', p.text, over(p.weakTint[1], p.surfaceAlt));
  for (const [level, fill] of [p.surface, ...p.weakTint].entries()) {
    for (const opacity of [1, pressedOpacity]) {
      const tile = over(over(fill, page), page, opacity);
      const ink = over(p.text, page, opacity);
      check(`weak ${level} / opacity ${opacity}`, ink, tile);
      check(`weak ${level} outline / opacity ${opacity}`, ink, page, 3);
    }
  }
  const selection = over(p.selection, page);
  check('selected word', p.primary, selection);
  check('individual word and details', p.text, selection);
  check('individual word divider', p.textMuted, selection, 3);
  const passage = (id: MistakeTypeId) => over(markTint(MISTAKE_TYPES[id].color), page);
  const control = (id: MistakeTypeId) => over(markTint(MISTAKE_TYPES[id].color), p.surfaceAlt);
  for (const id of ids) {
    const ink = p.markInk[id];
    check(id + ' review and idle control', ink, p.surface);
    check(id + ' selected badge', ink, selection);
    check(id + ' control label', p.text, control(id));
    check(id + ' control glyph and inner outline', ink, control(id));
    check(id + ' outer outline', ink, p.surfaceAlt, 3);
    check(id + ' word', p.text, passage(id));
    // Last mark determines the fill, but every ending type retains its badge.
    for (const other of ids) check(id + ' badge on ' + other, ink, passage(other));
  }
  const pairs = [];
  for (const [context, color] of Object.entries({
    passage,
    control,
    ink: (id: MistakeTypeId) => p.markInk[id],
  })) {
    for (const mode of Object.keys(simulations) as (keyof typeof simulations)[]) {
      const values = ids.map((id) => simulate(color(id), mode));
      for (const [i, a] of ids.entries()) {
        for (let j = i + 1; j < ids.length; j++) {
          const distance = Math.hypot(...values[i]!.map((v, k) => v - values[j]![k]!));
          pairs.push({ context, mode, a, b: ids[j]!, distance });
        }
      }
    }
  }
  return { checks, pairs };
}

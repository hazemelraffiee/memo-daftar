// Design tokens (BRIEF §8). Colors per scheme, spacing, radii and type.
// UI text uses IBM Plex Sans Arabic (it covers Latin too); Quran text uses only the KFGQPC font.

export const fonts = {
  quran: 'UthmanicHafs_V22',
  ui: 'IBMPlexSansArabic-Regular',
  uiMedium: 'IBMPlexSansArabic-Medium',
  uiSemiBold: 'IBMPlexSansArabic-SemiBold',
  uiBold: 'IBMPlexSansArabic-Bold',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radii = { sm: 6, md: 10, lg: 16, pill: 999 } as const;
export const minTapTarget = 48;

export const typeScale = {
  caption: { fontSize: 13, lineHeight: 20 },
  body: { fontSize: 16, lineHeight: 26 },
  title: { fontSize: 20, lineHeight: 30 },
  display: { fontSize: 28, lineHeight: 40 },
} as const;

export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  border: string;
  selection: string;
  /** Translucent fill for marked words (per-type color is mixed in at render). */
  weakTint: readonly [string, string, string];
}

export const palettes: Readonly<Record<'light' | 'dark', Palette>> = {
  light: {
    background: '#F7F3EA',
    surface: '#FFFDF8',
    surfaceAlt: '#EFE8D8',
    text: '#1C1A17',
    textMuted: '#5E584D',
    primary: '#1F5F4A',
    onPrimary: '#FFFDF8',
    accent: '#C9A227',
    border: '#D9D0BD',
    selection: '#1F5F4A33',
    weakTint: ['#F2B70533', '#F2B70566', '#F2B70599'],
  },
  dark: {
    background: '#141210',
    surface: '#1E1B18',
    surfaceAlt: '#2A2622',
    text: '#EDE7DA',
    textMuted: '#A8A091',
    primary: '#6FBF9F',
    onPrimary: '#0E1A15',
    accent: '#D9B84A',
    border: '#3A352E',
    selection: '#6FBF9F40',
    weakTint: ['#F2B70526', '#F2B7054D', '#F2B70580'],
  },
};

/** 8-digit hex with the given alpha (0..1) appended to a #RRGGBB color. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 7)}${a}`;
}

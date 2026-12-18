import type { MistakeTypeId } from '../domain/mistakeTypes';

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
  avatarDarkInk: string;
  textMuted: string;
  primary: string;
  onPrimary: string;
  accent: string;
  border: string;
  danger: string;
  markInk: Record<MistakeTypeId, string>;
  selection: string;
  /** Earlier weakness and heatmap fills. */
  weakTint: readonly [string, string, string];
}

export const palettes: Readonly<Record<'light' | 'dark', Palette>> = {
  light: {
    background: '#F7F3EA',
    surface: '#FFFDF8',
    surfaceAlt: '#EFE8D8',
    text: '#1C1A17',
    avatarDarkInk: '#000000',
    textMuted: '#5E584D',
    primary: '#1F5F4A',
    onPrimary: '#FFFDF8',
    accent: '#C9A227',
    border: '#D9D0BD',
    danger: '#A53A35',
    markInk: {
      forgot: '#7A3600',
      wrong_word: '#004D78',
      skipped: '#663C53',
      vowel: '#00533C',
      tajweed: '#254C63',
      hesitation: '#624400',
      mutashabih: '#5B3D70',
    },
    selection: '#1F5F4A33',
    weakTint: ['#F2B70533', '#F2B70566', '#F2B70599'],
  },
  dark: {
    background: '#141210',
    surface: '#1E1B18',
    surfaceAlt: '#2A2622',
    text: '#EDE7DA',
    avatarDarkInk: '#000000',
    textMuted: '#A8A091',
    primary: '#6FBF9F',
    onPrimary: '#0E1A15',
    accent: '#D9B84A',
    border: '#3A352E',
    danger: '#EC998E',
    markInk: {
      forgot: '#EDBB93',
      wrong_word: '#9FCAE2',
      skipped: '#E4B9D1',
      vowel: '#8CD3C0',
      tajweed: '#8DCCF0',
      hesitation: '#EEBE53',
      mutashabih: '#D0C2DA',
    },
    selection: '#6FBF9F40',
    weakTint: ['#F2B70526', '#F2B7054D', '#F2B70570'],
  },
};

/** 8-digit hex with the given alpha (0..1) appended to a #RRGGBB color. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex.slice(0, 7)}${a}`;
}

export const pressedOpacity = 0.94;
export const markTint = (color: string) => withAlpha(color, 0.3);

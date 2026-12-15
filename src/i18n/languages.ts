// Pure language logic (no React Native imports) so it can be unit-tested.

export const LANGUAGES = ['ar', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];
export const RTL_LANGUAGES: ReadonlySet<Language> = new Set(['ar']);

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/**
 * The stored choice wins; otherwise the first device language we support;
 * otherwise Arabic if the device prefers any Arabic locale, else English (D-14).
 */
export function resolveLanguage(
  stored: string | null,
  deviceLanguageCodes: readonly (string | null)[],
): Language {
  if (isLanguage(stored)) return stored;
  for (const code of deviceLanguageCodes) {
    const base = code?.toLowerCase().split(/[-_]/)[0];
    if (isLanguage(base)) return base;
  }
  return 'en';
}

export function isRtl(language: Language): boolean {
  return RTL_LANGUAGES.has(language);
}

/** Locale for Intl: Arabic UI numbers use Arabic-Indic digits. */
export function numberLocale(language: Language): string {
  return language === 'ar' ? 'ar-u-nu-arab' : 'en';
}

export function formatNumber(value: number, language: Language): string {
  return new Intl.NumberFormat(numberLocale(language)).format(value);
}

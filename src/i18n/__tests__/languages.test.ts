import * as fc from 'fast-check';

import { formatNumber, isRtl, LANGUAGES, resolveLanguage } from '../languages';

describe('resolveLanguage', () => {
  it('prefers the stored choice', () => {
    expect(resolveLanguage('en', ['ar'])).toBe('en');
    expect(resolveLanguage('ar', ['en-US'])).toBe('ar');
  });

  it('falls back to the first supported device language', () => {
    expect(resolveLanguage(null, ['de', 'ar-EG', 'en'])).toBe('ar');
    expect(resolveLanguage(null, ['fr', 'en-GB'])).toBe('en');
    expect(resolveLanguage('xx', ['AR_sa'])).toBe('ar');
  });

  it('defaults to English', () => {
    expect(resolveLanguage(null, [])).toBe('en');
    expect(resolveLanguage(null, [null, 'de'])).toBe('en');
  });

  it('always returns a supported language', () => {
    fc.assert(
      fc.property(fc.option(fc.string()), fc.array(fc.option(fc.string())), (stored, device) => {
        expect(LANGUAGES).toContain(resolveLanguage(stored, device));
      }),
    );
  });
});

describe('direction and numbers', () => {
  it('Arabic is RTL, English is LTR', () => {
    expect(isRtl('ar')).toBe(true);
    expect(isRtl('en')).toBe(false);
  });

  it('formats Arabic UI numbers with Arabic-Indic digits', () => {
    expect(formatNumber(6236, 'ar')).toBe('٦٬٢٣٦');
    expect(formatNumber(6236, 'en')).toBe('6,236');
  });
});

import { getLocales } from 'expo-localization';
import { createInstance } from 'i18next';
import { I18nManager } from 'react-native';
import { initReactI18next } from 'react-i18next';

import arBackup from '@messages/ar/backup.json';
import arCommon from '@messages/ar/common.json';
import arDev from '@messages/ar/dev.json';
import arMarking from '@messages/ar/marking.json';
import arScreens from '@messages/ar/screens.json';
import arSettings from '@messages/ar/settings.json';
import enBackup from '@messages/en/backup.json';
import enCommon from '@messages/en/common.json';
import enDev from '@messages/en/dev.json';
import enMarking from '@messages/en/marking.json';
import enScreens from '@messages/en/screens.json';
import enSettings from '@messages/en/settings.json';

import { getSetting, setSetting } from '@/settings/store';

import { isRtl, resolveLanguage, type Language } from './languages';

export * from './languages';

export const resources = {
  ar: {
    backup: arBackup,
    common: arCommon,
    screens: arScreens,
    settings: arSettings,
    dev: arDev,
    marking: arMarking,
  },
  en: {
    backup: enBackup,
    common: enCommon,
    screens: enScreens,
    settings: enSettings,
    dev: enDev,
    marking: enMarking,
  },
} as const;

export const NAMESPACES = ['common', 'screens', 'settings', 'dev', 'marking', 'backup'] as const;

const i18n = createInstance();
let current: Language = 'en';

/** Synchronous; call once before the first render (root layout module scope). */
export function initI18n(): Language {
  current = resolveLanguage(
    getSetting('language'),
    getLocales().map((l) => l.languageCode),
  );
  void i18n.use(initReactI18next).init({
    resources,
    lng: current,
    fallbackLng: 'en',
    ns: NAMESPACES,
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    initAsync: false,
    returnNull: false,
  });
  return current;
}

export function currentLanguage(): Language {
  return current;
}

/**
 * Makes the native layout direction match the language. Android applies a forceRTL
 * change only after a reload, so this returns true when the caller must reload.
 * A one-shot guard prevents a reload loop if the platform ignores the request.
 */
export function syncDirection(language: Language): boolean {
  const wantRtl = isRtl(language);
  I18nManager.allowRTL(wantRtl);
  I18nManager.forceRTL(wantRtl);
  if (I18nManager.isRTL === wantRtl) {
    if (getSetting('rtl_reload_guard')) setSetting('rtl_reload_guard', null);
    return false;
  }
  if (getSetting('rtl_reload_guard') === language) return false; // already tried once
  setSetting('rtl_reload_guard', language);
  return true;
}

/** Persists the language; the caller reloads the app afterwards (R-60). */
export function saveLanguage(language: Language): void {
  setSetting('language', language);
  const wantRtl = isRtl(language);
  I18nManager.allowRTL(wantRtl);
  I18nManager.forceRTL(wantRtl);
}

export default i18n;

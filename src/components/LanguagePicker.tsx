import { reloadAppAsync } from 'expo';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { currentLanguage, LANGUAGES, saveLanguage, type Language } from '@/i18n';
import { AppText } from './AppText';
import { Segmented } from './Segmented';

export function LanguagePicker({ compact, beforeReload }: { compact?: boolean; beforeReload?: () => void }) {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');
  const lang = currentLanguage();

  const chooseLanguage = (next: Language) => {
    if (next === lang) return;
    Alert.alert(t('languageReloadTitle'), t('languageReloadBody'), [
      { text: tc('cancel'), style: 'cancel' },
      {
        text: tc('confirm'),
        onPress: () => {
          beforeReload?.();
          saveLanguage(next);
          reloadAppAsync('language changed').catch(() =>
            Alert.alert(t('languageReloadFailedTitle'), t('languageReloadFailed')),
          );
        },
      },
    ]);
  };

  return (
    <>
      {!compact && (
        <AppText variant="title" weight="semiBold" accessibilityRole="header">
          {t('language')}
        </AppText>
      )}
      <Segmented
        value={lang}
        onChange={chooseLanguage}
        options={LANGUAGES.map((value) => ({
          value,
          label: t(`languageNames.${value}`),
          testID: `settings-lang-${value}`,
        }))}
      />
    </>
  );
}

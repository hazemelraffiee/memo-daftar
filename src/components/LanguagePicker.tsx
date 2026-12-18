import { reloadAppAsync } from 'expo';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { currentLanguage, LANGUAGES, saveLanguage, type Language } from '@/i18n';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

export function LanguagePicker({ beforeReload }: { beforeReload?: () => void }) {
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
      <AppText variant="title" weight="semiBold" accessibilityRole="header">
        {t('language')}
      </AppText>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {LANGUAGES.map((l) => (
          <Button
            key={l}
            label={t(`languageNames.${l}`)}
            selected={l === lang}
            onPress={() => chooseLanguage(l)}
            style={{ flex: 1 }}
            testID={`settings-lang-${l}`}
          />
        ))}
      </View>
    </>
  );
}

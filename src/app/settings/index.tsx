import { reloadAppAsync } from 'expo';
import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { currentLanguage, LANGUAGES, saveLanguage, type Language } from '@/i18n';
import { THEME_PREFERENCES, useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function SettingsScreen() {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');
  const { preference, setPreference } = useTheme();
  const lang = currentLanguage();

  const chooseLanguage = (next: Language) => {
    if (next === lang) return;
    Alert.alert(t('languageReloadTitle'), t('languageReloadBody'), [
      { text: tc('cancel'), style: 'cancel' },
      {
        text: tc('confirm'),
        onPress: () => {
          saveLanguage(next);
          void reloadAppAsync('language changed');
        },
      },
    ]);
  };

  return (
    <Screen title={t('title')}>
      <AppText variant="title" weight="semiBold">
        {t('language')}
      </AppText>
      <View style={styles.row}>
        {LANGUAGES.map((l) => (
          <Button
            key={l}
            label={t(`languageNames.${l}`)}
            selected={l === lang}
            onPress={() => chooseLanguage(l)}
            style={styles.flex}
            testID={`settings-lang-${l}`}
          />
        ))}
      </View>

      <AppText variant="title" weight="semiBold">
        {t('theme')}
      </AppText>
      <View style={styles.row}>
        {THEME_PREFERENCES.map((p) => (
          <Button
            key={p}
            label={t(`themeNames.${p}`)}
            selected={p === preference}
            onPress={() => setPreference(p)}
            style={styles.flex}
          />
        ))}
      </View>

      <View style={styles.links}>
        <Link href="/settings/profiles" asChild>
          <Button label={t('profiles')} />
        </Link>
        <Link href="/settings/backup" asChild>
          <Button label={t('backup')} />
        </Link>
        <Link href="/settings/about" asChild>
          <Button label={t('about')} testID="settings-about" />
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  links: { gap: spacing.sm, marginTop: spacing.lg },
});

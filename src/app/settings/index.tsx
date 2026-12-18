import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { PassagePreferences } from '@/settings/PassagePreferences';
import { usePassages } from '@/passages/PassageProvider';
import { StyleSheet, View } from 'react-native';

import { BackupLink } from '@/backup/BackupLink';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Screen } from '@/components/Screen';
import { THEME_PREFERENCES, useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function SettingsScreen() {
  const { t } = useTranslation('settings');
  const { preference, setPreference } = useTheme();
  const source = usePassages();
  return (
    <Screen title={t('title')}>
      <LanguagePicker />
      <AppText variant="title" weight="semiBold" accessibilityRole="header">
        {t('theme')}
      </AppText>
      <View style={styles.row}>
        {THEME_PREFERENCES.map((p) => (
          <Button
            key={p}
            testID={`settings-theme-${p}`}
            label={t(`themeNames.${p}`)}
            selected={p === preference}
            onPress={() => setPreference(p)}
            style={styles.flex}
          />
        ))}
      </View>

      {source && typeof source === 'object' ? <PassagePreferences /> : null}
      <View style={styles.links}>
        <Link href="/settings/profiles" asChild>
          <Button label={t('profiles')} testID="settings-profiles" />
        </Link>
        <BackupLink />
        <Link href="/settings/about" asChild>
          <Button label={t('about')} testID="settings-about" />
        </Link>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  flex: { flexBasis: 100, flexGrow: 1, paddingHorizontal: spacing.xs },
  links: { gap: spacing.sm, marginTop: spacing.lg },
});

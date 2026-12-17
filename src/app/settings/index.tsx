import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useState } from 'react';
import { usePassages } from '@/passages/PassageProvider';
import { tipsEnabled, setSetting } from '@/settings/store';
import { Alert, StyleSheet, View } from 'react-native';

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
  const [tips, setTips] = useState(tipsEnabled);
  const { t: ts } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  return (
    <Screen title={t('title')}>
      <LanguagePicker />
      <AppText variant="title" weight="semiBold">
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

      {source && typeof source === 'object' ? (
        <>
          <AppText weight="semiBold">{ts('tips.setting')}</AppText>
          <View style={styles.row}>
            {[true, false].map((enabled) => (
              <Button
                key={String(enabled)}
                testID={enabled ? 'tips-on' : 'tips-off'}
                style={styles.flex}
                selected={tips === enabled}
                label={ts(enabled ? 'tips.on' : 'tips.off')}
                onPress={() => {
                  try {
                    setSetting('tips_enabled', String(enabled));
                    setTips(enabled);
                  } catch {
                    Alert.alert(tm('error'));
                  }
                }}
              />
            ))}
          </View>
        </>
      ) : null}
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
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  links: { gap: spacing.sm, marginTop: spacing.lg },
});

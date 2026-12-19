import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { DeveloperPreview } from '@/components/DeveloperPreview';
import { Icon } from '@/components/Icon';
import { LanguagePicker } from '@/components/LanguagePicker';
import { ListRow } from '@/components/ListRow';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import { Segmented } from '@/components/Segmented';
import { TestDataBadge } from '@/components/TestDataBadge';
import { SHOW_TEST_DATA_LABEL, shouldShowTestDataLabel } from '@/components/TestDataLabel';
import { usePassages } from '@/passages/PassageProvider';
import { PassagePreferences, PassageSize } from '@/settings/PassagePreferences';
import { THEME_PREFERENCES, useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function SettingsScreen() {
  const { t } = useTranslation('settings');
  const router = useRouter();
  const { preference, setPreference } = useTheme();
  const source = usePassages();
  const ready = source && typeof source === 'object';
  return (
    <Screen title={t('title')}>
      <Section title={t('appearance')}>
        <View style={styles.choice}>
          <LanguagePicker />
        </View>
        <View style={styles.choice}>
          <AppText weight="semiBold" accessibilityRole="header">
            {t('theme')}
          </AppText>
          <Segmented
            value={preference}
            onChange={setPreference}
            options={THEME_PREFERENCES.map((value) => ({
              value,
              label: t(`themeNames.${value}`),
              testID: `settings-theme-${value}`,
            }))}
          />
        </View>
        {ready && <PassageSize />}
      </Section>
      {ready && <PassagePreferences />}
      <Section title={t('data')}>
        <ListRow
          leading="person"
          title={t('profiles')}
          testID="settings-profiles"
          trailing="chevron"
          onPress={() => router.push('/settings/profiles')}
        />
        <ListRow
          leading="archive"
          title={t('backup')}
          testID="settings-backup"
          trailing="chevron"
          onPress={() => router.push('/settings/backup')}
        />
        <ListRow
          leading="info"
          title={t('about')}
          testID="settings-about"
          trailing="chevron"
          onPress={() => router.push('/settings/about')}
        />
        {shouldShowTestDataLabel(SHOW_TEST_DATA_LABEL) && (
          <View style={styles.info}>
            <Icon name="info" />
            <View style={{ flex: 1 }}>
              <TestDataBadge testID="settings-test-data" />
            </View>
          </View>
        )}
      </Section>
      <DeveloperPreview grouped />
    </Screen>
  );
}

const styles = StyleSheet.create({
  choice: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: spacing.xs },
  info: { padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});

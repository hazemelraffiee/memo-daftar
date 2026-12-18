import { Redirect } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { BackupLink } from '@/backup/BackupLink';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DeveloperPreview } from '@/components/DeveloperPreview';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Screen } from '@/components/Screen';
import { currentLanguage } from '@/i18n';
import { NameField } from '@/profiles/ProfileFields';
import { useProfiles } from '@/profiles/useProfiles';
import { getSetting, setSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

export default function OnboardingScreen() {
  const { t } = useTranslation('screens');
  const { t: tc } = useTranslation();
  const { colors } = useTheme();
  const { current, nextColor, apply } = useProfiles();
  const [name, setName] = useState(() => getSetting('onboarding_name') ?? '');
  const nameRequired = !name.trim();
  function create() {
    apply((store) => store.add(name, nextColor, currentLanguage()));
  }
  if (current) return <Redirect href="/" />;
  return (
    <Screen title={t('onboarding.title')}>
      <View
        style={{
          padding: spacing.xl,
          gap: spacing.sm,
          backgroundColor: colors.primary,
          borderRadius: radii.lg,
          borderStartWidth: 6,
          borderColor: colors.accent,
        }}
      >
        <AppText variant="display" weight="bold" style={{ color: colors.onPrimary }}>
          {tc('appName')}
        </AppText>
        <AppText style={{ color: colors.onPrimary }}>{t('onboarding.how')}</AppText>
        <AppText style={{ color: colors.onPrimary }}>{t('onboarding.body')}</AppText>
      </View>
      <LanguagePicker beforeReload={() => setSetting('onboarding_name', name || null)} />
      <NameField name={name} onChange={setName} onSubmitEditing={nameRequired ? undefined : create} />
      {nameRequired ? <AppText variant="caption">{t('onboarding.nameRequired')}</AppText> : null}
      <Button
        testID="onboarding-create"
        label={t('onboarding.create')}
        kind="primary"
        disabled={nameRequired}
        accessibilityHint={nameRequired ? t('onboarding.nameRequired') : undefined}
        onPress={create}
      />
      <BackupLink first />
      <DeveloperPreview />
    </Screen>
  );
}

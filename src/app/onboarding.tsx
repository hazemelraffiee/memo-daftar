import { Redirect, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { LanguagePicker } from '@/components/LanguagePicker';
import { Screen } from '@/components/Screen';
import { currentLanguage } from '@/i18n';
import { NameField, ColorField } from '@/profiles/ProfileFields';
import { useProfiles } from '@/profiles/useProfiles';
import { getSetting, setSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function OnboardingScreen() {
  const { t } = useTranslation('screens');
  const { t: tc } = useTranslation();
  const { colors } = useTheme();
  const { current, nextColor, apply } = useProfiles();
  const [name, setName] = useState(() => getSetting('onboarding_name') ?? '');
  const router = useRouter();
  const [color, setColor] = useState<string>(nextColor);
  const nameRequired = !name.trim();
  function create() {
    apply((store) => store.add(name, color, currentLanguage()));
  }
  if (current) return <Redirect href="/" />;
  return (
    <Screen title={tc('appName')} headerShown={false}>
      <View style={{ alignSelf: 'flex-end', width: 200, maxWidth: '100%' }}>
        <LanguagePicker compact beforeReload={() => setSetting('onboarding_name', name || null)} />
      </View>
      <View style={{ gap: spacing.xs, marginBottom: spacing.sm }}>
        <Image
          accessible={false}
          source={require('../../assets/images/onboarding-icon.png')}
          style={{ width: 40, height: 40 }}
        />
        <AppText variant="display" weight="bold">
          {tc('appName')}
        </AppText>
        <AppText muted>{t('onboarding.subtitle')}</AppText>
      </View>
      <View style={{ gap: spacing.xs }}>
        <AppText accessibilityRole="header" variant="title" weight="semiBold">
          {t('onboarding.question')}
        </AppText>
        <AppText muted variant="caption">
          {t('onboarding.hint')}
        </AppText>
      </View>
      <NameField name={name} onChange={setName} onSubmitEditing={nameRequired ? undefined : create} />
      {nameRequired ? <AppText variant="caption">{t('onboarding.nameRequired')}</AppText> : null}
      <ColorField color={color} onChange={setColor} />
      <Button
        testID="onboarding-create"
        label={t('onboarding.create')}
        kind="primary"
        disabled={nameRequired}
        accessibilityHint={nameRequired ? t('onboarding.nameRequired') : undefined}
        onPress={create}
      />
      <View style={{ alignItems: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
          <Icon name="lock" size={16} color={colors.textMuted} />
          <AppText muted variant="caption" style={{ flexShrink: 1 }}>
            {t('onboarding.privacy')}
          </AppText>
        </View>
        <Button
          kind="text"
          accessibilityRole="link"
          testID="settings-backup"
          label={t('onboarding.backups')}
          onPress={() => router.push('/settings/backup')}
        />
      </View>
    </Screen>
  );
}

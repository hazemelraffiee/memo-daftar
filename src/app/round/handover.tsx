import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { usePassages } from '@/passages/PassageProvider';
import { Summary } from '@/passages/Summary';
import { resolveSelection, type HandoverParams } from '@/passages/selection';
import { useProfiles } from '@/profiles/useProfiles';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

export default function HandoverScreen() {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const source = usePassages();
  const { current } = useProfiles();
  const params = useLocalSearchParams<Partial<HandoverParams>>();
  const router = useRouter();
  if (source === 'loading') return <ActivityIndicator />;
  if (!current || !source || source === 'error') return <Redirect href="/" />;
  const range = resolveSelection(source, current.id, params);
  if (!range) return <Redirect href="/" />;
  return (
    <Screen title={t('handover.preview')}>
      <AppText weight="semiBold" style={{ color: colors.primary }}>
        {t('rangePicker.test')}
      </AppText>
      <AppText variant="display" weight="bold" style={{ marginVertical: spacing.xl }}>
        {t('handover.title')}
      </AppText>
      <AppText weight="semiBold">{t('rangePicker.for', { name: current.name })}</AppText>
      <Summary index={source.read.index} range={range} />
      <AppText muted>{t('handover.body')}</AppText>
      <Button
        testID="handover-edit"
        label={t('handover.edit')}
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/range-picker'))}
      />
      <Button
        kind="primary"
        testID="handover-home"
        label={t('home.title')}
        onPress={() => router.dismissTo('/')}
      />
    </Screen>
  );
}

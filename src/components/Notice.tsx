import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { Screen } from './Screen';

export function Loading() {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  return (
    <View
      testID="loading"
      accessibilityLiveRegion="polite"
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: colors.background,
      }}
    >
      <ActivityIndicator color={colors.primary} accessibilityLabel={t('notice.loading')} />
      <AppText muted>{t('notice.loading')}</AppText>
    </View>
  );
}

export function Notice({ reason }: { reason: 'error' | 'missing' | 'profile' | 'version' | 'stale' }) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <Screen title={t('notice.title')}>
      <AppText variant="title" weight="bold" accessibilityRole="header" style={{ color: colors.primary }}>
        {t('notice.title')}
      </AppText>
      <AppText accessibilityRole="alert" testID="notice-text">
        {t(`notice.${reason}`)}
      </AppText>
      <Button
        kind="primary"
        label={t('home.title')}
        testID="notice-home"
        onPress={() => router.dismissTo('/')}
      />
    </Screen>
  );
}

import Constants from 'expo-constants';
import { useTranslation } from 'react-i18next';
import { minTapTarget } from '@/theme/tokens';
import { Linking } from 'react-native';

import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { QURANPEDIA_DUMP_VERSION, QURANPEDIA_URL, REPO_URL } from '@/data/sources';
import { useTheme } from '@/theme/ThemeProvider';

export default function AboutScreen() {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');
  const { colors } = useTheme();
  const version = Constants.expoConfig?.version ?? '?';
  return (
    <Screen title={t('aboutTitle')}>
      <AppText variant="title" weight="bold">
        {tc('appName')}
      </AppText>
      <AppText muted>{t('version', { version })}</AppText>
      <AppText>{t('privacy')}</AppText>

      <AppText variant="title" weight="semiBold">
        {t('creditsTitle')}
      </AppText>
      <AppText>{t('creditKfgqpc')}</AppText>
      <AppText>{t('creditTanzil')}</AppText>
      <AppText
        accessibilityRole="link"
        style={{
          color: colors.primary,
          minHeight: minTapTarget,
          minWidth: minTapTarget,
          textDecorationLine: 'underline',
          textAlignVertical: 'center',
        }}
        onPress={() => void Linking.openURL(QURANPEDIA_URL)}
      >
        {t('creditQuranpedia', { version: QURANPEDIA_DUMP_VERSION })}
      </AppText>
      <AppText>{t('creditPlex')}</AppText>
      <AppText
        accessibilityRole="link"
        style={{
          color: colors.primary,
          minHeight: minTapTarget,
          minWidth: minTapTarget,
          textDecorationLine: 'underline',
          textAlignVertical: 'center',
        }}
        onPress={() => void Linking.openURL(REPO_URL)}
      >
        {t('sourceCode', { url: REPO_URL })}
      </AppText>
    </Screen>
  );
}

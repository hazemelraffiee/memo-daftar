import Constants from 'expo-constants';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import notices from '@/data/notices.json';
import { QURANPEDIA_DUMP_VERSION, QURANPEDIA_URL, REPO_URL } from '@/data/sources';
import { currentLanguage, formatNumber } from '@/i18n';
import { usePassages } from '@/passages/PassageProvider';
import { minTapTarget } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { version as syntheticVersion } from '../../../scripts/data/synthetic.json';

export default function AboutScreen() {
  const { t } = useTranslation('settings');
  const { t: tc } = useTranslation('common');
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const source = usePassages();
  const version = (Constants.expoConfig?.version ?? '?').replace(/\d/g, (d) =>
    formatNumber(Number(d), currentLanguage()),
  );
  const link = (url: string, label: string) => (
    <AppText
      accessibilityRole="link"
      style={{
        color: colors.primary,
        minHeight: minTapTarget,
        minWidth: minTapTarget,
        textDecorationLine: 'underline',
        textAlignVertical: 'center',
      }}
      onPress={() => void Linking.openURL(url).catch(() => Alert.alert(t('linkError')))}
    >
      {label}
    </AppText>
  );
  return (
    <Screen title={t('aboutTitle')}>
      <AppText variant="title" weight="bold">
        {tc('appName')}
      </AppText>
      <AppText muted>{t('version', { version })}</AppText>
      <AppText>{source === null ? t('noData') : t('syntheticData', { version: syntheticVersion })}</AppText>
      <AppText>{t('privacy')}</AppText>
      <AppText>{t('systemBackup')}</AppText>
      <AppText>{t('sharing')}</AppText>
      <AppText variant="title" weight="semiBold">
        {t('creditsTitle')}
      </AppText>
      <AppText>{t('creditKfgqpc')}</AppText>
      <AppText>{t('creditPlex')}</AppText>
      <AppText>{t('creditTanzil')}</AppText>
      {link(QURANPEDIA_URL, t('creditQuranpedia', { version: QURANPEDIA_DUMP_VERSION }))}
      {link(REPO_URL, t('sourceCode', { url: REPO_URL }))}
      <Button
        testID="about-notices"
        accessibilityState={{ expanded }}
        label={t('notices')}
        onPress={() => setExpanded(!expanded)}
      />
      {expanded &&
        notices.map(({ names, body }) => (
          <AppText key={names[0]} selectable>
            {names.join('\n') + '\n\n' + body}
          </AppText>
        ))}
    </Screen>
  );
}

import Constants from 'expo-constants';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Linking } from 'react-native';

import { AppText } from '@/components/AppText';
import { ListRow } from '@/components/ListRow';
import { Section } from '@/components/Section';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import notices from '@/data/notices.json';
import { QURANPEDIA_DUMP_VERSION, QURANPEDIA_URL, REPO_URL } from '@/data/sources';
import { currentLanguage, formatNumber } from '@/i18n';
import { usePassages } from '@/passages/PassageProvider';
import { minTapTarget, spacing } from '@/theme/tokens';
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
        padding: spacing.lg,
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
      <Section>
        <ListRow leading="book" title={tc('appName')} subtitle={t('version', { version })} />
        <ListRow title={source === null ? t('noData') : t('syntheticData', { version: syntheticVersion })} />
      </Section>
      <Section title={t('data')}>
        <ListRow leading="lock" title={t('privacy')} />
        <ListRow title={t('systemBackup')} />
        <ListRow title={t('sharing')} />
      </Section>
      <Section title={t('creditsTitle')}>
        <ListRow title={t('creditKfgqpc')} />
        <ListRow title={t('creditPlex')} />
        <ListRow title={t('creditTanzil')} />
        {link(QURANPEDIA_URL, t('creditQuranpedia', { version: QURANPEDIA_DUMP_VERSION }))}
        {link(REPO_URL, t('sourceCode', { url: REPO_URL }))}
        <ListRow
          testID="about-notices"
          expanded={expanded}
          title={t('notices')}
          trailing={<Icon name={expanded ? 'minus' : 'plus'} />}
          onPress={() => setExpanded(!expanded)}
        />
      </Section>
      {expanded &&
        notices.map(({ names, body }) => (
          <AppText key={names[0]} selectable>
            {names.join('\n') + '\n\n' + body}
          </AppText>
        ))}
    </Screen>
  );
}

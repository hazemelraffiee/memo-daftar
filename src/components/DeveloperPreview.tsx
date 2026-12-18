import { previewFlags } from '@/dev/previewFlags';
import { ListRow } from './ListRow';
import { Section } from './Section';
import { View } from 'react-native';
import { Link, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SyntheticCounts } from '@/dev/SyntheticCounts';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

export function DeveloperPreview({ grouped = false }: { grouped?: boolean }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { t: ts } = useTranslation('screens');
  if (!previewFlags.development && previewFlags.showDev !== '1') return null;
  if (grouped)
    return (
      <Section title={t('devSection')}>
        <ListRow
          title={ts('spike.title')}
          testID="home-spike"
          trailing="chevron"
          onPress={() => router.push('/spike')}
        />
        {previewFlags.synthetic === '1' ? (
          <View style={{ padding: spacing.md }}>
            <SyntheticCounts />
          </View>
        ) : null}
      </Section>
    );
  return (
    <>
      <AppText variant="caption" muted style={{ marginTop: spacing.lg }}>
        {t('devSection')}
      </AppText>
      <Link href="/spike" asChild>
        <Button label={ts('spike.title')} testID="home-spike" />
      </Link>
      {previewFlags.synthetic === '1' ? <SyntheticCounts /> : null}
    </>
  );
}

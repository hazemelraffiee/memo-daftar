import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { SyntheticCounts } from '@/dev/SyntheticCounts';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

export function DeveloperPreview() {
  const { t } = useTranslation();
  const { t: ts } = useTranslation('screens');
  if (!__DEV__ && process.env.EXPO_PUBLIC_SHOW_DEV !== '1') return null;
  return (
    <>
      <AppText variant="caption" muted style={{ marginTop: spacing.lg }}>
        {t('devSection')}
      </AppText>
      <Link href="/spike" asChild>
        <Button label={ts('spike.title')} testID="home-spike" />
      </Link>
      {process.env.EXPO_PUBLIC_SYNTHETIC_DB === '1' ? <SyntheticCounts /> : null}
    </>
  );
}

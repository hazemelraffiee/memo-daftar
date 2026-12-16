import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { currentLanguage, formatNumber } from '@/i18n';
import { usePassages } from '@/passages/PassageProvider';

export function SyntheticCounts() {
  const { t } = useTranslation();
  const source = usePassages();
  if (!source || source === 'loading') return null;
  const counts = source === 'error' ? null : source.counts;
  const number = (n: number) => formatNumber(n, currentLanguage());
  return (
    <AppText testID="synthetic-counts" variant="caption">
      {counts
        ? t('syntheticCounts', {
            surahs: number(counts.surahs),
            ayahs: number(counts.ayahs),
            words: number(counts.words),
            groups: number(counts.groups),
            pairs: number(counts.pairs),
          })
        : t('syntheticError')}
    </AppText>
  );
}

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components/AppText';
import { currentLanguage, formatNumber } from '@/i18n';
import { readSynthetic } from './synthetic';

let pending: ReturnType<typeof readSynthetic> | undefined;
export function SyntheticCounts() {
  const { t } = useTranslation();
  const [counts, setCounts] = useState<Awaited<ReturnType<typeof readSynthetic>> | null>();
  useEffect(() => {
    pending ??= readSynthetic(require('../../artifacts/synthetic/quran.db'));
    void pending.then(setCounts, () => setCounts(null));
  }, []);
  if (counts === undefined) return null;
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

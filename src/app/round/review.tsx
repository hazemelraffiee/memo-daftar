import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function ReviewScreen() {
  const { t } = useTranslation('screens');
  return <Placeholder title={t('review.title')} body={t('review.body')} phase="P3" />;
}

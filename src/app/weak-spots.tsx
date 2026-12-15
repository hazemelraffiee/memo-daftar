import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function WeakSpotsScreen() {
  const { t } = useTranslation('screens');
  return <Placeholder title={t('weakSpots.title')} body={t('weakSpots.body')} phase="P4" />;
}

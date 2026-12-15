import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function PassageScreen() {
  const { t } = useTranslation('screens');
  return <Placeholder title={t('passage.title')} body={t('passage.body')} phase="P4" />;
}

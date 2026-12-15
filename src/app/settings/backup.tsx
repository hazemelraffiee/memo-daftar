import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function BackupScreen() {
  const { t } = useTranslation('screens');
  return <Placeholder title={t('backup.title')} body={t('backup.body')} phase="P5" />;
}

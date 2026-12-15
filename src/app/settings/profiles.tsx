import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function ProfilesScreen() {
  const { t } = useTranslation('screens');
  return <Placeholder title={t('profiles.title')} body={t('profiles.body')} phase="P3" />;
}

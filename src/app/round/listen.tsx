import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function ListenScreen() {
  const { t } = useTranslation('screens');
  return (
    <Placeholder
      title={t('listen.title')}
      body={t('listen.body')}
      phase="P3"
      links={[{ href: '/round/review', label: t('review.title') }]}
    />
  );
}

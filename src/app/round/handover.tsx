import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function HandoverScreen() {
  const { t } = useTranslation('screens');
  return (
    <Placeholder
      title={t('handover.title')}
      body={t('handover.body')}
      phase="P3"
      links={[{ href: '/round/listen', label: t('listen.title') }]}
    />
  );
}

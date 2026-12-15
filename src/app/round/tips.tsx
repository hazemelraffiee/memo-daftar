import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function TipsScreen() {
  const { t } = useTranslation('screens');
  return (
    <Placeholder
      title={t('tips.title')}
      body={t('tips.body')}
      phase="P4"
      links={[{ href: '/round/handover', label: t('handover.title') }]}
    />
  );
}

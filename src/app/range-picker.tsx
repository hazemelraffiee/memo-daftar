import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function RangePickerScreen() {
  const { t } = useTranslation('screens');
  return (
    <Placeholder
      title={t('rangePicker.title')}
      body={t('rangePicker.body')}
      phase="P3"
      links={[{ href: '/round/tips', label: t('tips.title') }]}
    />
  );
}

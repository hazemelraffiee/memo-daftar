import { useTranslation } from 'react-i18next';

import { Placeholder } from '@/components/Placeholder';

export default function OnboardingScreen() {
  const { t } = useTranslation('screens');
  return <Placeholder title={t('onboarding.title')} body={t('onboarding.body')} phase="P3" />;
}

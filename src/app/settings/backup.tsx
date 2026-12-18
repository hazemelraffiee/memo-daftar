import { useTranslation } from 'react-i18next';
import { BackupScreen } from '@/backup/BackupScreen';
import { ListRow } from '@/components/ListRow';
import { ScreenSupplement } from '@/components/Screen';
import { Section } from '@/components/Section';

export default function BackupRoute() {
  const { t } = useTranslation('settings');
  return (
    <ScreenSupplement
      value={
        <Section title={t('data')}>
          <ListRow leading="lock" title={t('systemBackup')} />
          <ListRow leading="info" title={t('sharing')} />
        </Section>
      }
    >
      <BackupScreen />
    </ScreenSupplement>
  );
}

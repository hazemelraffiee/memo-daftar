import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/Button';

export function BackupLink({ first = false }: { first?: boolean }) {
  const { t } = useTranslation('backup');
  return (
    <Link href="/settings/backup" asChild>
      <Button label={t(first ? 'restore' : 'title')} testID="settings-backup" />
    </Link>
  );
}

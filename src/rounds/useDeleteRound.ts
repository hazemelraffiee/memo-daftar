import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { profiles } from '@/db/profiles';
import type { Passages } from '@/passages/PassageProvider';
import { setSetting } from '@/settings/store';

export function useDeleteRound(onDeleted: () => void) {
  const { t } = useTranslation('marking');
  const { t: tc } = useTranslation('common');
  return function remove(source: Passages, profileId: string, id: string) {
    Alert.alert(t('delete'), t('confirm'), [
      { text: tc('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          try {
            if (profiles().read().current?.id !== profileId) return;
            setSetting(`round_weak_${id}`, null);
            source.store.delete(id);
            onDeleted();
          } catch {
            Alert.alert(t('error'));
          }
        },
      },
    ]);
  };
}

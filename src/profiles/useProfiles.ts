import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { profiles } from '@/db/profiles';

type Store = ReturnType<typeof profiles>;

export function useProfiles() {
  const { t } = useTranslation('screens');
  const [store] = useState(() => profiles());
  const [state, setState] = useState(store.read);
  useFocusEffect(
    useCallback(() => {
      setState(store.read());
    }, [store]),
  );

  function apply(action: (store: Store) => ReturnType<Store['read']>) {
    try {
      setState(action(store));
      return true;
    } catch {
      setState(store.read());
      Alert.alert(t('profiles.error'));
      return false;
    }
  }

  return { ...state, apply };
}

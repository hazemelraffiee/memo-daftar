import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';
import { profiles } from '@/db/profiles';
import type { Passages } from '@/passages/PassageProvider';
import { rangeParams, resolveSelection, type Selection } from '@/passages/selection';

export function useStartRound(source: Passages, profileId: string) {
  const router = useRouter();
  const { t } = useTranslation('marking');
  const busy = useRef(false);
  const [active] = useState(() => source.store.active(profileId)?.state.round);
  const [reason, setReason] = useState<'stale' | 'version' | undefined>(
    active && active.quranDataVersion !== source.version ? 'version' : undefined,
  );

  function start(selection: Selection | null) {
    if (busy.current) return;
    busy.current = true;
    try {
      const current = profiles().read().current?.id;
      if (current !== profileId) return setReason('stale');
      const saved = source.store.active(current)?.state.round;
      if (saved?.id !== active?.id) return setReason('stale');
      if (saved) {
        if (saved.quranDataVersion !== source.version) return setReason('version');
        router.replace({ pathname: '/round/listen', params: { roundId: saved.id } });
        return;
      }
      const range =
        selection && resolveSelection(source, current, rangeParams(profileId, source.version, selection));
      if (!range) return setReason('stale');
      const { id: roundId } = source.store.start(current, range.startAyah, range.endAyah).state.round;
      router.replace({ pathname: '/round/listen', params: { roundId, fresh: '1' } });
    } catch {
      busy.current = false;
      Alert.alert(t('error'));
    }
  }
  return { active, reason, start };
}

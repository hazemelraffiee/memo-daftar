import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AppState } from 'react-native';
import type { Session } from './session';

export function useListenerClock(session: Session, active: boolean) {
  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      const tag = session.read().round.id;
      let timer: ReturnType<typeof setInterval> | undefined;
      function change(status: string) {
        if (status === 'active') {
          if (timer !== undefined || session.read().round.status !== 'active') return;
          if (!session.send({ kind: 'foreground' })) return;
          void activateKeepAwakeAsync(tag).catch(() => {});
          timer = setInterval(() => {
            if (!session.send({ kind: 'tick' })) change('background');
          }, 5000);
        } else if (timer !== undefined) {
          clearInterval(timer);
          timer = undefined;
          void deactivateKeepAwake(tag).catch(() => {});
          if (session.read().round.status === 'active') session.send({ kind: 'background' });
        }
      }
      const sub = AppState.addEventListener('change', change);
      change(AppState.currentState ?? 'active');
      return () => {
        sub.remove();
        change('background');
      };
    }, [session, active]),
  );
}

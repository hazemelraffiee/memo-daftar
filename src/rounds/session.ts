import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics';
import { Alert } from 'react-native';
import { selected, type Span } from '@/domain/round';
import i18n from '@/i18n';
import type { Passages } from '@/passages/PassageProvider';

type Handle = ReturnType<Passages['store']['start']>;
type Command = Parameters<Handle['dispatch']>[0];

export function session(handle: Handle) {
  const listeners = new Set<() => void>();
  const read = () => handle.state;
  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
  function send(command: Command) {
    const before = read();
    try {
      const next = handle.dispatch(command);
      if (next === before) return true;
      if (command.kind === 'toggle' && next.marks.length > before.marks.length)
        void impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
      if (!['tick', 'foreground', 'background'].includes(command.kind))
        listeners.forEach((notify) => notify());
      return true;
    } catch {
      Alert.alert(i18n.t('marking:error'));
      return false;
    }
  }
  // FlashList recycles rows. A primitive snapshot changes only for affected visible words.
  function rowKey({ startWord, endWord }: Span) {
    const state = read(),
      span = selected(state);
    const overlaps = (s: Span) => s.startWord <= endWord && s.endWord >= startWord;
    const selection =
      span && overlaps(span) ? [Math.max(span.startWord, startWord), Math.min(span.endWord, endWord)] : null;
    return JSON.stringify([selection, ...state.marks.filter(overlaps).map((m) => m.id)]);
  }
  return { read, send, subscribe, rowKey };
}
export type Session = ReturnType<typeof session>;

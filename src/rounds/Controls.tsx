import { focusAfterLayout } from '@/components/focus';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MISTAKE_TYPES } from '@/domain/mistakeTypes';
import { marksAt, matching, selected, type State } from '@/domain/round';
import { number } from '@/passages/Summary';
import { visibleTypes } from '@/settings/passage';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing, markTint } from '@/theme/tokens';
import type { Session } from './session';

export function Controls({
  state,
  session,
  finish,
  offer,
  dismiss,
}: {
  dismiss: () => void;
  offer: (id: string, word: number, returnFocus: () => void) => void;
  state: State;
  session: Session;
  finish: () => void;
}) {
  const { t } = useTranslation('marking');
  const { t: ts } = useTranslation('screens');
  const { colors } = useTheme();
  const [types] = useState(visibleTypes);
  const { fontScale, width } = useWindowDimensions();
  const status = useRef<React.ComponentRef<typeof Text>>(null);
  const span = selected(state);
  // Keyboard and accessibility activation can skip onTouchStart.
  function send(command: Parameters<Session['send']>[0]) {
    dismiss();
    return session.send(command);
  }
  const singleWord = span && span.startWord === span.endWord;
  const existing = singleWord ? marksAt(state, span.startWord) : [];
  return (
    <View
      onTouchStart={dismiss}
      style={{ backgroundColor: colors.surfaceAlt, padding: spacing.sm, gap: spacing.xs, maxHeight: '52%' }}
    >
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: spacing.xs }}>
        <View style={styles.row}>
          <AppText
            accessibilityLiveRegion="polite"
            variant="caption"
            weight="medium"
            style={{ flex: 1 }}
            ref={status}
            testID="mark-status"
          >
            {span
              ? t('selected', { value: number(span.endWord - span.startWord + 1) })
              : state.marks.length
                ? t('total', { value: number(state.marks.length) })
                : ts('listen.body')}
          </AppText>
          {span ? (
            <Button testID="mark-clear" label={t('clear')} onPress={() => send({ kind: 'clear' })} />
          ) : null}
        </View>
        {singleWord ? <AppText variant="caption">{t('rangeHint')}</AppText> : null}
        {existing.map((m) => (
          <Button
            key={m.id}
            testID={`remove-${m.type}-${m.startWord}-${m.endWord}`}
            label={t('remove', {
              type: t(`mistakeTypes.${m.type}`),
              start: number(m.startWord),
              end: number(m.endWord),
            })}
            onPress={() => send({ kind: 'remove', id: m.id })}
          />
        ))}
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {types.map((type) => {
            const { glyph, color } = MISTAKE_TYPES[type];
            const label = t(`mistakeTypes.${type}`);
            const marked = !!matching(state, type);
            return (
              <Pressable
                key={type}
                testID={`type-${type}`}
                accessibilityLabel={label}
                accessibilityRole="button"
                disabled={!span}
                accessibilityState={{ disabled: !span, selected: marked }}
                onPress={() => {
                  const before = session.read();
                  if (!send({ kind: 'toggle', type }) || type !== 'mutashabih') return;
                  const after = session.read();
                  const added = after.history[after.cursor - 1]?.after;
                  if (added && after.marks.length > before.marks.length)
                    offer(added.id, added.startWord, () => focusAfterLayout(status));
                }}
                style={({ pressed }) => [
                  styles.type,
                  fontScale > 1.2 && { flexBasis: '30%' },
                  (width < 360 || fontScale > 1.6) && { flexBasis: '46%' },
                  !span && { borderStyle: 'dashed' },
                  {
                    borderColor: pressed || marked ? colors.markInk[type] : colors.textMuted,
                    backgroundColor: pressed || marked ? markTint(color) : colors.surface,
                  },
                ]}
              >
                <AppText weight="bold" style={{ color: colors.markInk[type] }}>
                  {marked ? check : null}
                  {glyph}
                </AppText>
                <AppText
                  variant="caption"
                  weight="semiBold"
                  muted={!span}
                  style={{ textAlign: 'center', flexShrink: 1 }}
                >
                  {label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View testID="mark-actions" style={styles.row}>
        <Button
          style={styles.action}
          testID="mark-undo"
          label={t('undo')}
          disabled={!state.cursor}
          onPress={() => send({ kind: 'undo' })}
        />
        <Button
          style={styles.action}
          testID="mark-redo"
          label={t('redo')}
          disabled={state.cursor === state.history.length}
          onPress={() => send({ kind: 'redo' })}
        />
      </View>
      <View testID="mark-finish-row">
        <Button
          kind="primary"
          testID="round-finish"
          label={state.editing ? t('close') : t('finish')}
          onPress={finish}
        />
      </View>
    </View>
  );
}
const check = '✓';
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  type: {
    flexBasis: '23%',
    flexGrow: 1,
    minHeight: minTapTarget,
    minWidth: minTapTarget,
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.md,
  },
  action: { flex: 1, paddingHorizontal: spacing.xs },
});

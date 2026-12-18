import { focusAfterLayout } from '@/components/focus';
import { useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Button } from '@/components/Button';
import { MISTAKE_TYPES, type MistakeTypeId } from '@/domain/mistakeTypes';
import { marksAt, matching, selected, type State } from '@/domain/round';
import { number } from '@/passages/Summary';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing, markTint } from '@/theme/tokens';
import type { Session } from './session';

export function MarkPanel({
  state,
  session,
  types,
  offer,
  dismiss,
}: {
  dismiss: () => void;
  offer: (id: string, word: number) => void;
  state: State;
  session: Session;
  types: readonly MistakeTypeId[];
}) {
  const { t } = useTranslation('marking');
  const { colors } = useTheme();
  const status = useRef<React.ComponentRef<typeof Text>>(null);
  useEffect(() => focusAfterLayout(status), []);
  const span = selected(state)!;
  // Keyboard and accessibility activation can skip onTouchStart.
  function send(command: Parameters<Session['send']>[0]) {
    dismiss();
    return session.send(command);
  }
  const singleWord = span.startWord === span.endWord;
  const existing = singleWord
    ? marksAt(state, span.startWord)
    : state.marks.filter((m) => m.startWord === span.startWord && m.endWord === span.endWord);
  return (
    <View
      onTouchStart={dismiss}
      style={{
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.md,
        maxHeight: '45%',
        borderTopStartRadius: radii.lg,
        borderTopEndRadius: radii.lg,
        elevation: 5,
      }}
    >
      <ScrollView
        testID="mark-panel"
        style={{ flexShrink: 1 }}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.sm }}
      >
        <View style={styles.row}>
          <AppText
            accessibilityLiveRegion="polite"
            variant="caption"
            weight="medium"
            style={{ flex: 1 }}
            ref={status}
            testID="mark-status"
          >
            {t('selected', { value: number(span.endWord - span.startWord + 1) })}
          </AppText>
          <IconButton
            name="close"
            testID="mark-clear"
            accessibilityLabel={t('clear')}
            onPress={() => send({ kind: 'clear' })}
          />
        </View>
        {singleWord ? <AppText variant="caption">{t('rangeHint')}</AppText> : null}
        {existing.map((m) => (
          <Button
            key={m.id}
            icon="trash"
            kind="danger"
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
            const { color } = MISTAKE_TYPES[type];
            const label = t(`mistakeTypes.${type}`);
            const marked = !!matching(state, type);
            return (
              <Pressable
                key={type}
                testID={`type-${type}`}
                accessibilityLabel={label}
                accessibilityRole="button"
                accessibilityState={{ selected: marked }}
                onPress={() => {
                  const before = session.read();
                  if (!send({ kind: 'toggle', type }) || type !== 'mutashabih') return;
                  const after = session.read();
                  const added = after.history[after.cursor - 1]?.after;
                  if (added && after.marks.length > before.marks.length) offer(added.id, added.startWord);
                }}
                style={({ pressed }) => [
                  styles.type,
                  {
                    borderColor: pressed || marked ? colors.markInk[type] : colors.textMuted,
                    backgroundColor: pressed || marked ? markTint(color) : colors.surface,
                  },
                ]}
              >
                <View
                  style={{
                    backgroundColor: colors.markInk[type],
                    width: 8,
                    height: 24,
                    borderRadius: radii.pill,
                  }}
                />
                <Icon name={`type-${type}`} color={colors.markInk[type]} size={20} />
                <AppText variant="caption" weight="semiBold" style={{ flexShrink: 1 }}>
                  {label}
                </AppText>
                {marked && <Icon name="check" size={16} />}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  type: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 56,
    minWidth: minTapTarget,
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderWidth: 1,
    borderRadius: radii.md,
  },
});

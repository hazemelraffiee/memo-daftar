import { useTranslation } from 'react-i18next';
import { Pressable, Text, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { marksAt, selected, type Span } from '@/domain/round';
import { tint } from '@/domain/weakness';
import { number } from '@/passages/Summary';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, minTapTarget, spacing } from '@/theme/tokens';
import type { Session } from './session';
import type { slices } from './slices';

const levels = ['none', 'light', 'medium', 'strong'] as const;

// Sibling controls stay individually focusable when Android flattens nested Text.
export function WordDetails({
  words,
  session,
  interactive,
  scores,
  size,
  expanded,
}: {
  words: ReturnType<typeof slices>;
  session: Session;
  interactive: boolean;
  scores?: Map<number, number>;
  size: number;
  expanded: boolean;
}) {
  const { t } = useTranslation('marking');
  const { t: ts } = useTranslation('screens');
  const { colors } = useTheme();
  const state = session.read();
  const span = selected(state);
  const first = words[0]!.gid,
    last = words[words.length - 1]!.gid;
  const overlaps = (s: Span) => s.startWord <= last && s.endWord >= first;
  const range = (s: Span) => t('range', { start: number(s.startWord), end: number(s.endWord) });
  const markText = (m: (typeof state.marks)[number]) =>
    t('marked', { type: t(`mistakeTypes.${m.type}`), range: range(m) });
  const earlier = (gid: number) => {
    const level = tint(scores?.get(gid) ?? 0);
    return level ? t('earlier', { level: ts(`weakSpots.${levels[level]}`) }) : '';
  };
  if (!expanded)
    return (
      <>
        {span && overlaps(span) ? (
          <AppText variant="caption" weight="bold">
            {t('selection', { range: range(span) })}
          </AppText>
        ) : null}
        {state.marks.filter(overlaps).map((m) => (
          <AppText variant="caption" key={m.id}>
            {markText(m)}
          </AppText>
        ))}
        {scores &&
          words.map(({ gid }) => {
            const weakness = earlier(gid);
            return weakness ? (
              <AppText variant="caption" key={gid}>
                {[t('word', { value: number(gid) }), weakness].join(' · ')}
              </AppText>
            ) : null;
          })}
      </>
    );
  return (
    <>
      {words.map(({ gid, body }) => {
        const chosen = !!span && gid >= span.startWord && gid <= span.endWord;
        const info = [
          t('word', { value: number(gid) }),
          chosen && t('selection', { range: range(span!) }),
          ...marksAt(state, gid).map(markText),
          earlier(gid),
        ]
          .filter(Boolean)
          .join(' · ');
        const props = {
          testID: `individual-${gid}`,
          accessible: true,
          accessibilityLabel: [body, info].join(' · '),
          style: {
            minHeight: minTapTarget,
            minWidth: minTapTarget,
            padding: spacing.sm,
            borderBottomWidth: 1,
            borderColor: colors.textMuted,
            backgroundColor: chosen ? colors.selection : colors.surface,
          },
          children: (
            <>
              <Text
                allowFontScaling={false}
                style={{
                  fontFamily: fonts.quran,
                  writingDirection: 'rtl',
                  fontSize: size,
                  lineHeight: size * 2,
                  color: colors.text,
                }}
              >
                {body}
              </Text>
              <AppText variant="caption">{info}</AppText>
            </>
          ),
        };
        return interactive ? (
          <Pressable
            key={gid}
            {...props}
            accessibilityRole="button"
            accessibilityState={{ selected: chosen }}
            onPress={() => session.send({ kind: 'tap', word: gid })}
          />
        ) : (
          <View key={gid} {...props} accessibilityRole="text" />
        );
      })}
    </>
  );
}

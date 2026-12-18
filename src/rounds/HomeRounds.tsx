import { useRouter } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { ListRow } from '@/components/ListRow';
import { Section } from '@/components/Section';
import { currentLanguage, numberLocale } from '@/i18n';
import type { Passages } from '@/passages/PassageProvider';
import { number, useRangeLabel } from '@/passages/Summary';
import { Trend, useTrendLabel, windowSize } from '@/passages/Trend';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, withAlpha } from '@/theme/tokens';
import { useDeleteRound } from './useDeleteRound';

type Props = { source: Passages; profileId: string };
function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: withAlpha(colors.primary, 0.12) }]}>{children}</View>;
}

export function RoundEntry({
  source,
  profileId,
  rounds,
  onDeleted,
}: Props & { rounds: number; onDeleted: () => void }) {
  const { t } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const router = useRouter();
  const remove = useDeleteRound(onDeleted);
  const label = useRangeLabel(source.read.index);
  const state = source.store.active(profileId)?.state;
  const active = state?.round;
  let range: string | undefined;
  if (active && active.quranDataVersion === source.version) {
    try {
      const passage = source.read.passageFor(profileId, active.passageId);
      if (passage) range = label(passage);
    } catch {
      // A missing address should not prevent continuing the round.
    }
  }
  return (
    <Card>
      {active ? (
        active.quranDataVersion !== source.version ? (
          <>
            <AppText>{tm('blocked')}</AppText>
            <AppText>{tm('blockedExplain')}</AppText>
            <Button
              kind="danger"
              icon="trash"
              testID="home-blocked-delete"
              label={tm('deleteBlocked')}
              onPress={() => remove(source, profileId, active.id)}
            />
          </>
        ) : (
          <>
            <AppText variant="title" weight="bold">
              {t('home.continueRound')}
            </AppText>
            {range && state ? (
              <AppText variant="caption" muted testID="home-continue-context">
                {t('home.continueContext', {
                  range,
                  total: tm('total', { value: number(state.marks.length) }),
                })}
              </AppText>
            ) : null}
            <Button
              kind="primary"
              icon="play"
              label={t('home.resume')}
              accessibilityLabel={t('home.continueRound')}
              testID="home-continue"
              onPress={() => router.push({ pathname: '/round/listen', params: { roundId: active.id } })}
            />
          </>
        )
      ) : null}
      <Button
        kind={active ? 'text' : 'primary'}
        icon="plus"
        label={t('home.newRound')}
        testID="home-new-round"
        onPress={() => router.push('/range-picker')}
      />
      {!active ? (
        <AppText
          variant="caption"
          style={{ textAlign: 'center' }}
          testID={rounds === 0 ? 'home-first-run' : undefined}
        >
          {t('home.firstRun')}
        </AppText>
      ) : null}
    </Card>
  );
}

export function RecentPassages({ source, profileId }: Props) {
  const { t } = useTranslation('screens');
  const router = useRouter();
  const { colors } = useTheme();
  const label = useRangeLabel(source.read.index);
  const { t: tm } = useTranslation('marking');
  const describe = useTrendLabel();
  const [limit, setLimit] = useState(3);
  const rows = source.read.recent(profileId, limit + 1);
  if (!rows.length) return null;
  const stamp = new Intl.DateTimeFormat(numberLocale(currentLanguage()), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return (
    <Section title={t('home.recent')}>
      {rows.slice(0, limit).map((row, i) => {
        const points = source.read.totals(profileId, row.id, windowSize);
        const latest = points.at(-1);
        const range = label(row);
        const summary = latest
          ? t('passage.latest', {
              date: stamp.format(latest.startedAt),
              total: tm('total', { value: number(latest.total) }),
            })
          : t('passage.empty');
        return (
          <View key={row.id} style={styles.recent}>
            <View style={{ flex: 1 }}>
              <ListRow
                title={range}
                subtitle={summary}
                onPress={() =>
                  router.push({ pathname: '/passage/[passageId]', params: { passageId: row.id } })
                }
                testID={`home-passage-${i}`}
                accessibilityLabel={
                  latest
                    ? t('passage.trendLink', { range, summary, trend: describe(points) })
                    : t('passage.link', { range, summary })
                }
                trailing={
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Trend points={points} mini />
                    <Icon name="chevron" size={16} color={colors.textMuted} />
                  </View>
                }
              />
            </View>
            <IconButton
              name="play"
              color={colors.primary}
              accessibilityLabel={t('home.again')}
              testID={`home-passage-${i}-again`}
              onPress={() =>
                router.push({
                  pathname: '/range-picker',
                  params: { startAyah: row.startAyah, endAyah: row.endAyah },
                })
              }
            />
          </View>
        );
      })}
      {rows.length > limit ? (
        <Button kind="text" label={t('passage.earlier')} onPress={() => setLimit(limit + 10)} />
      ) : null}
    </Section>
  );
}
const styles = StyleSheet.create({
  card: { borderRadius: radii.lg, padding: spacing.lg, gap: spacing.sm },
  recent: { flexDirection: 'row', alignItems: 'center', paddingEnd: spacing.xs },
});

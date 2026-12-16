import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View, StyleSheet } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import type { Passages } from '@/passages/PassageProvider';
import { number, useRangeLabel } from '@/passages/Summary';
import { Trend, useTrendLabel, windowSize } from '@/passages/Trend';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';

type Props = { source: Passages; profileId: string };
export function RoundEntry({ source, profileId }: Props) {
  const { t } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const active = source.store.active(profileId)?.state.round;
  return (
    <>
      <AppText weight="medium" variant="caption">
        {t('rangePicker.test')}
      </AppText>
      {active ? (
        active.quranDataVersion !== source.version ? (
          <AppText>{tm('blocked')}</AppText>
        ) : (
          <Link href={{ pathname: '/round/listen', params: { roundId: active.id } }} asChild>
            <Button kind="primary" label={t('home.continueRound')} testID="home-continue" />
          </Link>
        )
      ) : (
        <Link href="/range-picker" asChild>
          <Button kind="primary" label={t('home.newRound')} testID="home-new-round" />
        </Link>
      )}
      <Link href={{ pathname: '/weak-spots', params: { profileId, version: source.version } }} asChild>
        <Button label={t('home.weakSpots')} testID="home-weak" />
      </Link>
    </>
  );
}
export function RecentPassages({ source, profileId }: Props) {
  const { t } = useTranslation('screens');
  const router = useRouter();
  const { colors } = useTheme();
  const label = useRangeLabel(source.read.index);
  const describe = useTrendLabel();
  const [limit, setLimit] = useState(3);
  const rows = source.read.recent(profileId, limit + 1);
  if (!rows.length) return null;
  return (
    <>
      <AppText variant="title" weight="semiBold">
        {t('rangePicker.recent')}
      </AppText>
      {rows.slice(0, limit).map((row, i) => {
        const points = source.read.totals(profileId, row.id, windowSize);
        const latest = points.at(-1);
        const range = label(row);
        const summary = latest ? t('passage.latest', { value: number(latest.total) }) : t('passage.empty');
        return (
          <Pressable
            key={row.id}
            onPress={() => router.push({ pathname: '/passage/[passageId]', params: { passageId: row.id } })}
            testID={`home-passage-${i}`}
            accessibilityRole="button"
            accessibilityLabel={t('passage.link', { range, summary: latest ? describe(points) : summary })}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: pressed ? colors.surfaceAlt : colors.surface },
            ]}
          >
            <View style={{ flex: 1 }}>
              <AppText weight="semiBold">{range}</AppText>
              <AppText muted variant="caption">
                {summary}
              </AppText>
            </View>
            <Trend points={points} mini />
          </Pressable>
        );
      })}
      {rows.length > limit ? (
        <Button label={t('passage.earlier')} onPress={() => setLimit(limit + 10)} />
      ) : null}
    </>
  );
}
const styles = StyleSheet.create({
  card: {
    minHeight: minTapTarget,
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
});

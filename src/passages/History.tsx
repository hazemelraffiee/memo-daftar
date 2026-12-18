import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, Pressable } from 'react-native';
import { AppText } from '@/components/AppText';
import { TestDataLabel } from '@/components/TestDataLabel';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { currentLanguage, numberLocale } from '@/i18n';
import { useDeleteRound } from '@/rounds/useDeleteRound';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import type { Passages } from './PassageProvider';
import { number, useRangeLabel } from './Summary';
import { Trend, windowSize } from './Trend';

type Passage = NonNullable<ReturnType<Passages['read']['passageFor']>>;

export function History({ source, passage, name }: { source: Passages; passage: Passage; name: string }) {
  const { t } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const { t: common } = useTranslation('common');
  const router = useRouter();
  const { colors } = useTheme();
  const label = useRangeLabel(source.read.index);
  const [page, setPage] = useState(0);
  // Read totals on each render, including returns from Review and local deletions.
  const [, setRevision] = useState(0);
  const remove = useDeleteRound(() => setRevision((value) => value + 1));
  const points = source.read.totals(passage.profileId, passage.id);
  const lastPage = Math.max(0, Math.ceil(points.length / windowSize) - 1);
  const current = Math.min(page, lastPage);
  const end = points.length - current * windowSize;
  const start = Math.max(0, end - windowSize);
  const visible = points.slice(start, end);
  const stamp = new Intl.DateTimeFormat(numberLocale(currentLanguage()), {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  return (
    <Screen title={t('passage.title')}>
      <TestDataLabel color={colors.primary} />
      <View>
        <AppText muted>{t('rangePicker.for', { name })}</AppText>
        <AppText variant="display" weight="bold">
          {label(passage)}
        </AppText>
      </View>
      {!visible.length ? (
        <>
          <AppText testID="history-empty">{t('passage.empty')}</AppText>
          <Button
            testID="history-empty-start"
            label={t('home.newRound')}
            onPress={() => router.push('/range-picker')}
          />
        </>
      ) : (
        <>
          <View style={[styles.panel, { backgroundColor: colors.surface }]}>
            <AppText weight="semiBold" variant="title">
              {t('passage.trend')}
            </AppText>
            <AppText variant="caption" muted>
              {visible.length === 1 ? t('passage.round', { value: number(end) }) : t('passage.order')}
            </AppText>
            <Trend
              points={visible}
              offset={start}
              peak={points.reduce((max, p) => Math.max(max, p.total), 1)}
            />
          </View>
          <AppText variant="title" weight="semiBold">
            {tm('saved')}
          </AppText>
          {lastPage > 0 ? (
            <View style={styles.row}>
              <Button
                style={styles.flex}
                disabled={current === 0}
                label={t('passage.newer')}
                onPress={() => setPage(current - 1)}
              />
              <Button
                style={styles.flex}
                disabled={current === lastPage}
                label={tm('older')}
                onPress={() => setPage(current + 1)}
              />
            </View>
          ) : null}
          {visible
            .slice()
            .reverse()
            .map((point, i) => {
              const round = t('passage.round', { value: number(end - i) });
              const date = stamp.format(point.startedAt);
              const duration = tm('duration', {
                minutes: number(Math.floor(point.activeMs / 60000)),
                seconds: number(Math.floor(point.activeMs / 1000) % 60),
              });
              const total = tm('total', { value: number(point.total) });
              const summary = t('passage.attempt', { round, date, duration, total });
              if (point.version !== source.version)
                return (
                  <View key={point.id}>
                    <AppText>{summary}</AppText>
                    <AppText muted>{tm('blocked')}</AppText>
                    <Button
                      testID={`history-blocked-delete-${point.id}`}
                      label={tm('deleteBlocked')}
                      onPress={() => remove(source, passage.profileId, point.id)}
                    />
                  </View>
                );
              return (
                <Pressable
                  key={point.id}
                  onPress={() =>
                    router.push({
                      pathname: '/round/review',
                      params: { roundId: point.id, historyId: passage.id },
                    })
                  }
                  testID={`saved-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={summary}
                  style={({ pressed }) => [
                    styles.panel,
                    styles.row,
                    { alignItems: 'center' },
                    { backgroundColor: pressed ? colors.surfaceAlt : colors.surface },
                  ]}
                >
                  <View style={[styles.flex, { gap: spacing.xs }]}>
                    <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
                      <AppText weight="semiBold">{round}</AppText>
                      <AppText weight="bold" style={{ color: colors.primary }}>
                        {total}
                      </AppText>
                    </View>
                    <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
                      <AppText muted variant="caption">
                        {date}
                      </AppText>
                      <AppText muted variant="caption">
                        {duration}
                      </AppText>
                    </View>
                  </View>
                  <AppText muted importantForAccessibility="no">
                    {common('chevron')}
                  </AppText>
                </Pressable>
              );
            })}
        </>
      )}
    </Screen>
  );
}
const styles = StyleSheet.create({
  panel: { padding: spacing.lg, borderRadius: radii.lg, gap: spacing.xs, minHeight: minTapTarget },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});

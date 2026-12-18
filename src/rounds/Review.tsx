import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { Sheet } from '@/components/Sheet';
import { profiles } from '@/db/profiles';
import { MISTAKE_TYPES, MISTAKE_TYPE_IDS } from '@/domain/mistakeTypes';
import type { Passages } from '@/passages/PassageProvider';
import { number } from '@/passages/Summary';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, withAlpha } from '@/theme/tokens';
import { Passage } from './Passage';
import type { Session } from './session';
import { useDeleteRound } from './useDeleteRound';

export function Review({
  menu,
  closeMenu,
  source,
  session,
  exit,
  params,
}: {
  menu: boolean;
  closeMenu: () => void;
  source: Passages;
  session: Session;
  exit: () => void;
  params: { roundId: string; historyId?: string };
}) {
  const { t } = useTranslation('marking');
  const { t: ts } = useTranslation('screens');
  const remove = useDeleteRound(exit);
  const { colors } = useTheme();
  const router = useRouter();
  const { round } = session.read();
  const { profileId, passageId, id, activeMs } = round;
  const result = source.read.compare(profileId, passageId, id);
  if (!result) return null;
  const { current, delta } = result;
  const canResume = !source.store.active(profileId);
  function resume() {
    if (session.read().round.status !== 'done' || profiles().read().current?.id !== profileId) return;
    if (source.store.active(profileId)) return Alert.alert(t('conflict'));
    if (session.send({ kind: 'resume' })) router.replace({ pathname: '/round/listen', params });
  }
  const change = delta?.total ?? 0;
  const ink = change < 0 ? colors.primary : change > 0 ? colors.danger : colors.textMuted;
  const peak = Math.max(...Object.values(current.byType));
  const summary = (
    <View style={{ padding: spacing.md, gap: spacing.sm }}>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View>
          <AppText
            variant="display"
            weight="bold"
            testID="review-total"
            style={{ fontSize: 56, lineHeight: 66 }}
          >
            {number(current.total)}
          </AppText>
          <AppText muted>{t(current.total === 1 ? 'mistake' : 'mistakes')}</AppText>
        </View>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          <View
            style={[
              styles.row,
              styles.chip,
              { backgroundColor: change ? withAlpha(ink, 0.1) : colors.surfaceAlt },
            ]}
          >
            {change !== 0 && <Icon name={change < 0 ? 'down' : 'up'} size={16} color={ink} />}
            <AppText
              variant="caption"
              testID="review-comparison"
              weight="semiBold"
              style={{ color: ink, flexShrink: 1 }}
            >
              {!delta
                ? t('first')
                : delta.total === 0
                  ? t('same')
                  : t(delta.total < 0 ? 'fewer' : 'more', { value: number(Math.abs(delta.total)) })}
            </AppText>
          </View>
          <View style={styles.row}>
            <Icon name="info" size={16} color={colors.textMuted} />
            <AppText variant="caption" muted testID="review-duration" style={{ flexShrink: 1 }}>
              {t('duration', {
                minutes: number(Math.floor(activeMs / 60000)),
                seconds: number(Math.floor(activeMs / 1000) % 60),
              })}
            </AppText>
          </View>
        </View>
        {!current.total && (
          <AppText weight="semiBold" style={{ color: colors.primary }}>
            {t('clean')}
          </AppText>
        )}
      </View>
      {current.total > 0 && (
        <>
          <AppText weight="semiBold" accessibilityRole="header">
            {t('byType')}
          </AppText>
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            {MISTAKE_TYPE_IDS.map((type) => {
              const count = current.byType[type];
              if (!count) return null;
              const color = MISTAKE_TYPES[type].color;
              const label = t(`mistakeTypes.${type}`);
              return (
                <View
                  key={type}
                  testID={`count-${type}`}
                  accessible
                  accessibilityLabel={t('typeCount', { type: label, value: number(count) })}
                  style={[styles.row, { minHeight: 40 }]}
                >
                  <View style={{ width: 10, height: 10, borderRadius: radii.pill, backgroundColor: color }} />
                  <Icon name={`type-${type}`} color={colors.markInk[type]} size={18} />
                  <AppText style={{ flex: 1 }}>{label}</AppText>
                  <View style={{ flex: 1, backgroundColor: colors.surfaceAlt, borderRadius: radii.pill }}>
                    <View
                      style={{
                        width: `${(100 * count) / peak}%`,
                        height: 10,
                        borderRadius: radii.pill,
                        backgroundColor: color,
                      }}
                    />
                  </View>
                  <AppText weight="bold" style={{ minWidth: 24 }}>
                    {number(count)}
                  </AppText>
                </View>
              );
            })}
          </View>
        </>
      )}
    </View>
  );
  return (
    <>
      <Passage
        source={source}
        session={session}
        start={round.revealedStartAyah}
        end={round.revealedEndAyah}
        weak={false}
        interactive={false}
        header={summary}
      />
      <View style={[styles.row, { padding: spacing.sm }]}>
        <Button
          style={styles.flex}
          testID="review-edit"
          icon="edit"
          label={t('edit')}
          onPress={() => session.send({ kind: 'edit' })}
        />
        <Button style={styles.flex} testID="review-done" label={t('close')} kind="primary" onPress={exit} />
      </View>
      <Sheet visible={menu} title={ts('listen.menu')} testID="review-menu" onClose={closeMenu}>
        <ScrollView style={{ flexShrink: 1 }}>
          {canResume ? (
            <ListRow
              leading="play"
              testID="review-resume"
              title={t('resume')}
              onPress={() => {
                closeMenu();
                resume();
              }}
            />
          ) : (
            <AppText muted>{t('conflict')}</AppText>
          )}
          <ListRow
            destructive
            leading="trash"
            testID="review-delete"
            title={t('delete')}
            onPress={() => {
              closeMenu();
              remove(source, profileId, id);
            }}
          />
        </ScrollView>
      </Sheet>
    </>
  );
}
const styles = StyleSheet.create({
  card: { borderRadius: radii.lg, padding: spacing.md, gap: spacing.sm },
  chip: {
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    maxWidth: '100%',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, paddingHorizontal: spacing.xs },
});

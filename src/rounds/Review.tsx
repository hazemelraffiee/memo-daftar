import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { profiles } from '@/db/profiles';
import { MISTAKE_TYPES, MISTAKE_TYPE_IDS } from '@/domain/mistakeTypes';
import type { Passages } from '@/passages/PassageProvider';
import { number } from '@/passages/Summary';
import { setSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { Passage } from './Passage';
import type { Session } from './session';

export function Review({
  source,
  session,
  exit,
  params,
}: {
  source: Passages;
  session: Session;
  exit: () => void;
  params: { roundId: string; historyId?: string };
}) {
  const { t } = useTranslation('marking');
  const { t: tc } = useTranslation();
  const { colors } = useTheme();
  const router = useRouter();
  const { round } = session.read();
  const { profileId, passageId, id, activeMs } = round;
  const result = source.read.compare(profileId, passageId, id);
  if (!result) return null;
  const { current, delta } = result;
  const canResume = !source.store.active(profileId);
  function remove() {
    Alert.alert(t('delete'), t('confirm'), [
      { text: tc('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          try {
            if (profiles().read().current?.id !== profileId) return;
            setSetting(`round_weak_${id}`, null);
            source.store.delete(id);
            exit();
          } catch {
            Alert.alert(t('error'));
          }
        },
      },
    ]);
  }
  function resume() {
    if (session.read().round.status !== 'done' || profiles().read().current?.id !== profileId) return;
    if (source.store.active(profileId)) return Alert.alert(t('conflict'));
    if (session.send({ kind: 'resume' })) router.replace({ pathname: '/round/listen', params });
  }
  const summary = (
    <View style={{ padding: spacing.md, gap: spacing.sm }}>
      <View
        style={{
          backgroundColor: colors.surface,
          borderRadius: radii.lg,
          padding: spacing.lg,
          gap: spacing.sm,
        }}
      >
        <AppText variant="display" weight="bold" testID="review-total">
          {t('total', { value: number(current.total) })}
        </AppText>
        <AppText testID="review-comparison" weight="semiBold" style={{ color: colors.primary }}>
          {!delta
            ? t('first')
            : delta.total === 0
              ? t('same')
              : t(delta.total < 0 ? 'fewer' : 'more', { value: number(Math.abs(delta.total)) })}
        </AppText>
        <AppText muted testID="review-duration">
          {t('duration', {
            minutes: number(Math.floor(activeMs / 60000)),
            seconds: number(Math.floor(activeMs / 1000) % 60),
          })}
        </AppText>
        <View style={[styles.row, { flexWrap: 'wrap' }]}>
          {MISTAKE_TYPE_IDS.map((type) => (
            <View
              key={type}
              accessible
              accessibilityLabel={[t(`mistakeTypes.${type}`), number(current.byType[type])].join(' · ')}
              style={[styles.row, { flexBasis: '48%', flexGrow: 1 }]}
            >
              <AppText style={{ color: colors.markInk[type] }}>{MISTAKE_TYPES[type].glyph}</AppText>
              <AppText style={{ flex: 1 }} variant="caption">
                {t(`mistakeTypes.${type}`)}
              </AppText>
              <AppText weight="bold" testID={`count-${type}`}>
                {number(current.byType[type])}
              </AppText>
            </View>
          ))}
        </View>
      </View>
      {canResume ? null : <AppText muted>{t('conflict')}</AppText>}
      <View style={styles.row}>
        <Button
          style={styles.flex}
          testID="review-edit"
          label={t('edit')}
          onPress={() => session.send({ kind: 'edit' })}
        />
        {canResume ? (
          <Button style={styles.flex} testID="review-resume" label={t('resume')} onPress={resume} />
        ) : null}
      </View>
      <Button testID="review-delete" label={t('delete')} onPress={remove} />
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
      <Button
        testID="review-done"
        label={t('close')}
        kind="primary"
        style={{ margin: spacing.sm }}
        onPress={exit}
      />
    </>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, paddingHorizontal: spacing.xs },
});

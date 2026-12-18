import { Link, Redirect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { DeveloperPreview } from '@/components/DeveloperPreview';
import { Screen } from '@/components/Screen';
import { currentLanguage, formatNumber } from '@/i18n';
import { usePassages } from '@/passages/PassageProvider';
import { RoundEntry, RecentPassages } from '@/rounds/HomeRounds';
import { displayName } from '@/profiles/displayName';
import { useProfiles } from '@/profiles/useProfiles';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

export default function Home() {
  const { t } = useTranslation('screens');
  const { t: tc } = useTranslation();
  const { colors } = useTheme();
  const { current, active, archived, apply } = useProfiles();
  const source = usePassages();
  const all = [...active, ...archived];
  const ready = source && typeof source === 'object';
  if (!current) return <Redirect href="/onboarding" />;
  return (
    <Screen title={tc('appName')}>
      <View
        testID="home-hero"
        style={[styles.hero, { backgroundColor: colors.surface, borderColor: current.color }]}
      >
        <AppText muted weight="medium">
          {t('home.currentProfile')}
        </AppText>
        <AppText variant="display" weight="bold" testID="current-name">
          {displayName(current, all)}
        </AppText>
        <AppText style={{ color: colors.primary }} weight="semiBold">
          {current.rounds
            ? t('profiles.rounds', { total: formatNumber(current.rounds, currentLanguage()) })
            : t('home.empty')}
        </AppText>
        <AppText muted>{t('home.local')}</AppText>
      </View>
      {source === 'error' ? (
        <AppText accessibilityRole="alert" testID="home-data-error">
          {t('home.dataError')}
        </AppText>
      ) : null}
      {ready ? (
        <RoundEntry
          rounds={current.rounds}
          source={source}
          profileId={current.id}
          onDeleted={() => apply((store) => store.read())}
        />
      ) : null}
      {ready ? <RecentPassages key={current.id} source={source} profileId={current.id} /> : null}
      {active.length > 1 ? (
        <>
          <AppText weight="semiBold">{t('home.switchTitle')}</AppText>
          <View style={styles.choices}>
            {active
              .filter((p) => p.id !== current.id)
              .map((p) => (
                <Button
                  key={p.id}
                  label={displayName(p, all)}
                  accessibilityLabel={t('home.switchTo', { name: displayName(p, all) })}
                  style={{ borderStartWidth: 5, borderStartColor: p.color, maxWidth: '100%' }}
                  testID={`switch-${p.id}`}
                  onPress={() => apply((store) => store.select(p.id))}
                />
              ))}
          </View>
        </>
      ) : null}
      <Link href="/settings/profiles" asChild>
        <Button kind={ready ? 'secondary' : 'primary'} label={t('home.manage')} testID="home-profiles" />
      </Link>
      <Link href="/settings" asChild>
        <Button label={t('home.settings')} testID="home-settings" />
      </Link>
      <DeveloperPreview />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderStartWidth: 7, borderRadius: radii.lg, padding: spacing.xl, gap: spacing.xs },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});

import { Link, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { currentLanguage, formatNumber } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radii, spacing } from '@/theme/tokens';

// Placeholder Home (P3 builds the real one). Also the entry to every skeleton screen.
export default function Home() {
  const { t } = useTranslation();
  const { t: ts } = useTranslation('screens');
  const { colors } = useTheme();
  const lang = currentLanguage();

  const screens: { href: Href; label: string }[] = [
    { href: '/onboarding', label: ts('onboarding.title') },
    { href: '/range-picker', label: ts('rangePicker.title') },
    { href: '/round/tips', label: ts('tips.title') },
    { href: '/round/handover', label: ts('handover.title') },
    { href: '/round/listen', label: ts('listen.title') },
    { href: '/round/review', label: ts('review.title') },
    { href: '/passage/demo', label: ts('passage.title') },
    { href: '/weak-spots', label: ts('weakSpots.title') },
    { href: '/settings/profiles', label: ts('profiles.title') },
    { href: '/settings/backup', label: ts('backup.title') },
    { href: '/settings/about', label: t('appName') },
  ];

  return (
    <Screen title={t('appName')}>
      <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="display" weight="bold" testID="home-title">
          {t('appName')}
        </AppText>
        <AppText muted>{t('tagline')}</AppText>
        <AppText style={[styles.quran, { color: colors.text }]}>{QURAN_SAMPLE}</AppText>
        <AppText variant="caption" muted>
          {t('sampleNumber', { value: formatNumber(6236, lang) })}
        </AppText>
      </View>

      <AppText variant="caption" muted>
        {ts('home.currentProfile')}
      </AppText>
      <AppText weight="medium">{ts('home.noProfile')}</AppText>

      <Link href="/range-picker" asChild>
        <Button kind="primary" label={ts('home.newRound')} testID="home-new-round" />
      </Link>
      <View style={styles.row}>
        <Link href="/weak-spots" asChild>
          <Button label={ts('home.weakSpots')} style={styles.flex} />
        </Link>
        <Link href="/settings" asChild>
          <Button label={ts('home.settings')} style={styles.flex} testID="home-settings" />
        </Link>
      </View>

      {__DEV__ || process.env.EXPO_PUBLIC_SHOW_DEV === '1' ? (
        <>
          <AppText variant="title" weight="semiBold" style={styles.section}>
            {t('devSection')}
          </AppText>
          <Link href="/spike" asChild>
            <Button label={ts('spike.title')} testID="home-spike" />
          </Link>
          <AppText variant="caption" muted>
            {t('allScreens')}
          </AppText>
          {screens.map((s) => (
            <Link key={String(s.href)} href={s.href} asChild>
              <Button label={s.label} />
            </Link>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

// Al-Fatiha 1:2, aya_text verbatim from KFGQPC hafsData_v2-0 (no-break space + the font's ayah-end glyph),
// shown to check the Quran font.
const QURAN_SAMPLE = 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ\u00A0\uFC01';

const styles = StyleSheet.create({
  hero: { padding: spacing.lg, borderRadius: radii.lg, borderWidth: 1, gap: spacing.sm },
  quran: { fontFamily: fonts.quran, fontSize: 26, lineHeight: 52, writingDirection: 'rtl' },
  row: { flexDirection: 'row', gap: spacing.md },
  flex: { flex: 1 },
  section: { marginTop: spacing.lg },
});

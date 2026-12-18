import { Link } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import type { Profile } from '@/db/profiles';
import { currentLanguage, formatNumber } from '@/i18n';
import { displayName } from '@/profiles/displayName';
import { useProfiles } from '@/profiles/useProfiles';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

export default function ProfilesScreen() {
  const { t } = useTranslation('screens');
  const { current, active, archived, apply } = useProfiles();
  const { colors } = useTheme();

  function row(p: Profile) {
    const name = displayName(p, [...active, ...archived]);
    return (
      <View key={p.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: p.color }]}>
        <View style={styles.heading}>
          <AppText variant="title" weight="semiBold" style={styles.name}>
            {name}
          </AppText>
          {current?.id === p.id ? (
            <AppText weight="semiBold" style={{ color: colors.primary }}>
              {t('profiles.current')}
            </AppText>
          ) : null}
        </View>
        <AppText muted>{t('profiles.rounds', { total: formatNumber(p.rounds, currentLanguage()) })}</AppText>
        <View style={styles.heading}>
          <Link href={{ pathname: '/settings/profile', params: { id: p.id } }} asChild>
            <Button
              label={t('profiles.edit')}
              accessibilityLabel={t('profiles.editName', { name })}
              style={styles.action}
              testID={`edit-${p.id}`}
            />
          </Link>
          {p.archivedAt === null && current?.id !== p.id ? (
            <Button
              label={t('profiles.use')}
              testID={`use-${p.id}`}
              accessibilityLabel={t('profiles.useName', { name })}
              style={styles.action}
              onPress={() => apply((store) => store.select(p.id))}
            />
          ) : null}
          {p.archivedAt !== null ? (
            <Button
              label={t('profiles.restore')}
              testID={`restore-${p.id}`}
              accessibilityLabel={t('profiles.restoreName', { name })}
              style={styles.action}
              onPress={() => apply((store) => store.restore(p.id))}
            />
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <Screen title={t('profiles.title')}>
      <Link href="/settings/profile" asChild>
        <Button kind="primary" label={t('profiles.add')} testID="profile-add" />
      </Link>
      {active.map(row)}
      {archived.length ? (
        <>
          <AppText variant="title" weight="semiBold">
            {t('profiles.archived')}
          </AppText>
          {archived.map(row)}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm, padding: spacing.lg, borderStartWidth: 6, borderRadius: radii.lg },
  heading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  name: { flexGrow: 1, flexShrink: 1 },
  action: { flexGrow: 1, flexBasis: 120 },
});

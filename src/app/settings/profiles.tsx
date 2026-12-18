import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { Screen } from '@/components/Screen';
import { Section } from '@/components/Section';
import type { Profile } from '@/db/profiles';
import { number } from '@/passages/Summary';
import { Avatar } from '@/profiles/Avatar';
import { displayName } from '@/profiles/displayName';
import { useProfiles } from '@/profiles/useProfiles';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

export default function ProfilesScreen() {
  const { t } = useTranslation('screens');
  const router = useRouter();
  const { current, active, archived, apply } = useProfiles();
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const all = [...active, ...archived];

  function row(p: Profile) {
    const name = displayName(p, all);
    const isCurrent = current?.id === p.id;
    const rounds = t('profiles.rounds', { total: number(p.rounds) });
    return (
      <View key={p.id}>
        <ListRow
          title={name}
          subtitle={rounds}
          testID={`edit-${p.id}`}
          accessibilityLabel={t('profiles.editName', {
            name,
            rounds,
            status: isCurrent ? t('profiles.current') : '',
          }).trim()}
          leading={<Avatar name={p.name} color={p.color} />}
          trailing={
            isCurrent ? (
              <View style={styles.trailing}>
                <View style={[styles.chip, { backgroundColor: colors.primary }]}>
                  <Icon name="check" size={16} color={colors.onPrimary} />
                  <AppText
                    variant="caption"
                    weight="semiBold"
                    style={{ color: colors.onPrimary, flexShrink: 1 }}
                  >
                    {t('profiles.current')}
                  </AppText>
                </View>
                <Icon name="chevron" color={colors.textMuted} />
              </View>
            ) : (
              'chevron'
            )
          }
          onPress={() => router.push({ pathname: '/settings/profile', params: { id: p.id } })}
        />
        {p.archivedAt !== null && (
          <Button
            kind="text"
            label={t('profiles.restore')}
            testID={`restore-${p.id}`}
            accessibilityLabel={t('profiles.restoreName', { name })}
            onPress={() => apply((store) => store.restore(p.id))}
          />
        )}
      </View>
    );
  }

  return (
    <Screen title={t('profiles.title')}>
      <Section>{active.map(row)}</Section>
      {archived.length ? (
        <Section>
          <ListRow
            leading="archive"
            title={t('profiles.archived')}
            expanded={expanded}
            testID="profiles-archived"
            trailing={expanded ? <Icon name="expand" color={colors.textMuted} /> : 'chevron'}
            onPress={() => setExpanded(!expanded)}
          />
          {expanded && archived.map(row)}
        </Section>
      ) : null}
      <Button
        kind="primary"
        icon="plus"
        full
        label={t('profiles.add')}
        testID="profile-add"
        onPress={() => router.push('/settings/profile')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  trailing: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, maxWidth: '48%' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    flexShrink: 1,
  },
});

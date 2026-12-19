import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Icon } from '@/components/Icon';
import { ListRow } from '@/components/ListRow';
import { Sheet } from '@/components/Sheet';
import type { Profile } from '@/db/profiles';
import { number } from '@/passages/Summary';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import { Avatar } from './Avatar';
import { displayName } from './displayName';

interface Props {
  current: Profile;
  active: Profile[];
  archived: Profile[];
  onSelect: (id: string) => boolean;
}

export function HomeReciter({ current, active, archived, onSelect }: Props) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const all = [...active, ...archived];
  function navigate(path: '/settings/profile' | '/settings/profiles') {
    setOpen(false);
    router.push(path);
  }
  return (
    <>
      <Pressable
        testID="home-reciter"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [
          styles.pill,
          { backgroundColor: pressed ? colors.surfaceAlt : colors.surface, borderColor: colors.border },
        ]}
        onPress={() => setOpen(true)}
      >
        <View style={[styles.dot, { backgroundColor: current.color }]} />
        <View style={{ flex: 1 }}>
          <AppText muted variant="caption">
            {t('home.currentProfile')}
          </AppText>
          <AppText weight="semiBold" testID="current-name">
            {displayName(current, all)}
          </AppText>
        </View>
        <Icon name="expand" color={colors.textMuted} />
      </Pressable>
      {open && (
        <Sheet
          visible
          onClose={() => setOpen(false)}
          title={t('home.switchTitle')}
          testID="home-reciter-sheet"
        >
          <ScrollView>
            {active.map((p) => {
              const name = displayName(p, all);
              const selected = p.id === current.id;
              return (
                <ListRow
                  key={p.id}
                  testID={`switch-${p.id}`}
                  title={name}
                  subtitle={t('profiles.rounds', { total: number(p.rounds) })}
                  selected={selected}
                  accessibilityLabel={t('home.switchTo', { name })}
                  leading={<Avatar name={p.name} color={p.color} />}
                  trailing={selected && <Icon name="check" color={colors.primary} />}
                  onPress={() => {
                    if (selected || onSelect(p.id)) setOpen(false);
                  }}
                />
              );
            })}
            <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
              <ListRow
                leading="plus"
                title={t('profiles.add')}
                testID="home-add-reciter"
                trailing="chevron"
                onPress={() => navigate('/settings/profile')}
              />
              <ListRow
                leading="person"
                title={t('home.manage')}
                trailing="chevron"
                testID="home-profiles"
                onPress={() => navigate('/settings/profiles')}
              />
            </View>
          </ScrollView>
        </Sheet>
      )}
    </>
  );
}
const styles = StyleSheet.create({
  pill: {
    minHeight: minTapTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radii.pill,
  },
  dot: { width: 16, height: 16, borderRadius: radii.pill },
});

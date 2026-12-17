import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import type { Profile } from '@/db/profiles';
import { divisions } from '@/domain/weakMap';
import { tint } from '@/domain/weakness';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, pressedOpacity, radii, spacing } from '@/theme/tokens';
import type { Passages } from './PassageProvider';
import { number } from './Summary';

const levels = ['none', 'light', 'medium', 'strong'] as const;
type Props = {
  current: Profile;
  source: Passages;
  map: NonNullable<ReturnType<Passages['read']['weakMap']>>;
  path: number[];
};

export function WeakSpots({ current, source, map, path }: Props) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const { unit, tiles, scores, empty } = map;
  const area = (key: (typeof divisions)[number] | 'ayah', id: number) =>
    t('rangePicker.field', { unit: t(`rangePicker.${key}`), value: number(id) });
  const strength = (level: ReturnType<typeof tint>) => t(`weakSpots.${levels[level]}`);
  const fill = (level: number) => ({ backgroundColor: colors.weakTint[level - 1] ?? colors.surface });
  const heading = unit ?? 'words';
  return (
    <Screen title={t('weakSpots.title')}>
      <AppText weight="medium" variant="caption">
        {t('rangePicker.test')}
      </AppText>
      <View style={[styles.banner, { backgroundColor: colors.surface, borderStartColor: current.color }]}>
        <AppText weight="semiBold">{t('rangePicker.for', { name: current.name })}</AppText>
        {path.length ? (
          <AppText style={{ color: colors.primary }}>
            {path.map((id, i) => area(divisions[i]!, id)).join(' · ')}
          </AppText>
        ) : null}
      </View>
      {empty ? (
        <AppText testID="weak-empty">{t(path.length ? 'weakSpots.unseen' : 'weakSpots.empty')}</AppText>
      ) : (
        <>
          <AppText variant="title" weight="bold" accessibilityRole="header">
            {t(`weakSpots.${heading}`)}
          </AppText>
          <AppText muted>{t(unit ? 'weakSpots.body' : 'weakSpots.key')}</AppText>
          {!scores.size ? <AppText testID="weak-clean">{t('weakSpots.clean')}</AppText> : null}
          {unit ? (
            <View style={styles.grid}>
              {tiles.map(({ id, covered, total, level }) => {
                const name = area(unit, id);
                const coverage = t('weakSpots.coverage', { seen: number(covered), total: number(total) });
                const label = covered ? strength(level) : t('weakSpots.unseen');
                return (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    disabled={!covered}
                    accessibilityState={{ disabled: !covered }}
                    testID={`weak-${unit}-${id}`}
                    accessibilityLabel={t('weakSpots.tile', { area: name, level: label, coverage })}
                    onPress={() =>
                      router.push({
                        pathname: '/weak-spots',
                        params: {
                          profileId: current.id,
                          version: source.version,
                          path: [...path, id].join('.'),
                        },
                      })
                    }
                    style={({ pressed }) => [
                      styles.tile,
                      covered ? fill(level) : { borderStyle: 'dashed' },
                      {
                        borderColor: covered ? colors.text : colors.textMuted,
                        width: fontScale > 1.2 ? '48%' : '31%',
                        opacity: pressed ? pressedOpacity : 1,
                      },
                    ]}
                  >
                    <AppText weight="semiBold" muted={!covered}>
                      {name}
                    </AppText>
                    <AppText variant="caption" muted={!covered}>
                      {label}
                    </AppText>
                    <AppText variant="caption" muted={!covered}>
                      {coverage}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            tiles.map(({ id, covered }) => {
              const row = source.read.index.ayah(id);
              const ayah = area('ayah', row.number);
              return (
                <View key={id} style={styles.section}>
                  <AppText weight="semiBold" accessibilityRole="header" style={{ color: colors.primary }}>
                    {ayah}
                  </AppText>
                  {covered ? (
                    <View style={styles.grid}>
                      {Array.from({ length: row.endWord - row.startWord + 1 }, (_, i) => {
                        const gid = row.startWord + i;
                        const level = tint(scores.get(gid) ?? 0);
                        const value = number(i + 1);
                        const label = strength(level);
                        return (
                          <View
                            key={gid}
                            accessible
                            accessibilityRole="text"
                            testID={`heat-word-${gid}`}
                            accessibilityLabel={t('weakSpots.word', { ayah, value, level: label })}
                            style={[styles.word, fill(level), { width: fontScale > 1.2 ? '31%' : '23%' }]}
                          >
                            <AppText weight="bold">{value}</AppText>
                            <AppText variant="caption">{label}</AppText>
                          </View>
                        );
                      })}
                    </View>
                  ) : (
                    <AppText muted variant="caption">
                      {t('weakSpots.unseen')}
                    </AppText>
                  )}
                </View>
              );
            })
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  banner: { borderStartWidth: 4, borderRadius: radii.md, padding: spacing.md, gap: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    borderWidth: 1,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    minHeight: minTapTarget,
    minWidth: minTapTarget,
  },
  word: { borderRadius: radii.sm, alignItems: 'center', paddingVertical: spacing.xs },
  section: { gap: spacing.xs },
});

import { useNavigation, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { TestDataBadge } from '@/components/TestDataBadge';
import { Screen } from '@/components/Screen';
import type { Profile } from '@/db/profiles';
import { divisions } from '@/domain/weakMap';
import { tint } from '@/domain/weakness';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, pressedOpacity, radii, spacing, withAlpha } from '@/theme/tokens';
import type { Passages } from './PassageProvider';
import { rangeParams } from './selection';
import { number } from './Summary';

const levels = ['none', 'light', 'medium', 'strong'] as const;
type Props = {
  current: Profile;
  source: Passages;
  map: NonNullable<ReturnType<Passages['read']['weakMap']>>;
  path: number[];
};

function practiceRange({ source, map: { unit, tiles, empty } }: Props) {
  if (unit || empty || !tiles.length) return;
  try {
    return source.read.index.range(tiles[0]!.id, tiles.at(-1)!.id);
  } catch {
    return;
  }
}

export function WeakSpots(props: Props) {
  const { current, source, map, path } = props;
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const router = useRouter();
  const navigation = useNavigation();
  const { width, fontScale } = useWindowDimensions();
  const available = width - 2 * spacing.lg;
  const minimum = Math.max(minTapTarget, Math.ceil(36 * fontScale));
  const columns = Math.max(1, Math.min(5, Math.floor((available + spacing.sm) / (minimum + spacing.sm))));
  const size = Math.max(minTapTarget, Math.floor((available + spacing.sm) / columns) - spacing.sm);
  const square = { width: size, height: size };
  const { unit, tiles, scores, empty } = map;
  const area = (key: (typeof divisions)[number] | 'ayah', id: number) =>
    t('rangePicker.field', { unit: t(`rangePicker.${key}`), value: number(id) });
  const names = path.map((id, i) => area(divisions[i]!, id));
  const crumbs = [t('weakSpots.all'), ...names];
  const range = practiceRange(props);
  const strength = (level: ReturnType<typeof tint>) => t(`weakSpots.${levels[level]}`);
  const fills = [colors.selection, ...colors.weakTint];
  // The fifth swatch bridges low weakness and clear without adding a score threshold.
  const scale = [...colors.weakTint].reverse().concat(withAlpha(colors.primary, 0.09), colors.selection);
  const dashed = { ...styles.dashed, borderColor: colors.textMuted };
  const params = { profileId: current.id, version: source.version };
  function goUp(depth: number) {
    const target = path.slice(0, depth).join('.') || undefined;
    // dismissTo matches the route name, which is identical at every depth.
    const state = navigation.getState();
    const count = path.length - depth;
    const ancestor = state?.routes[state.index - count];
    const previous = ancestor?.params as { profileId?: string; version?: string; path?: string } | undefined;
    if (
      ancestor?.name === 'weak-spots' &&
      previous?.profileId === current.id &&
      previous.version === source.version &&
      previous.path === target
    ) {
      router.dismiss(count);
    } else {
      router.replace({ pathname: '/weak-spots', params: target ? { ...params, path: target } : params });
    }
  }
  return (
    <Screen
      title={names.join(t('weakSpots.separator')) || t('weakSpots.title')}
      footer={
        range ? (
          <View style={styles.footer}>
            <Button
              kind="primary"
              icon="play"
              testID="weak-practise"
              label={t('weakSpots.practise')}
              onPress={() =>
                router.push({
                  pathname: '/range-picker',
                  params: rangeParams(current.id, source.version, range),
                })
              }
            />
          </View>
        ) : null
      }
    >
      <View>
        <AppText variant="caption" muted>
          {t('rangePicker.for', { name: current.name })}
        </AppText>
        <View style={styles.crumbs}>
          {crumbs.map((label, i) =>
            i === path.length ? (
              <AppText key={i} testID={`weak-crumb-${i}`} weight="semiBold">
                {label}
              </AppText>
            ) : (
              <View key={i} style={styles.row}>
                <Button
                  kind="text"
                  style={styles.crumb}
                  label={label}
                  testID={`weak-crumb-${i}`}
                  onPress={() => goUp(i)}
                />
                <Icon name="chevron" size={14} color={colors.textMuted} />
              </View>
            ),
          )}
        </View>
        <TestDataBadge />
      </View>
      {empty ? (
        <View style={styles.state}>
          <Icon name="grid" size={32} color={colors.primary} />
          <AppText style={styles.center} testID="weak-empty">
            {t(path.length ? 'weakSpots.unseen' : 'weakSpots.empty')}
          </AppText>
          <Button
            kind="primary"
            testID="weak-empty-start"
            label={t('home.newRound')}
            onPress={() => router.push('/range-picker')}
          />
        </View>
      ) : (
        <>
          <View style={styles.legend}>
            <View style={[styles.row, styles.scale]}>
              <AppText muted variant="caption" style={styles.label}>
                {t('weakSpots.weakEnd')}
              </AppText>
              {scale.map((backgroundColor) => (
                <View key={backgroundColor} style={[styles.swatch, { backgroundColor }]} />
              ))}
              <AppText muted variant="caption" style={styles.label}>
                {t('weakSpots.strongEnd')}
              </AppText>
            </View>
            <View style={styles.row}>
              <View style={[styles.swatch, dashed]} />
              <AppText muted variant="caption">
                {t('weakSpots.notHeard')}
              </AppText>
            </View>
          </View>
          {!scores.size ? (
            <View style={styles.state}>
              <Icon name="check" size={24} color={colors.primary} />
              <AppText style={styles.center} testID="weak-clean">
                {t('weakSpots.clean')}
              </AppText>
            </View>
          ) : null}
          <AppText weight="semiBold" accessibilityRole="header">
            {t(`weakSpots.${unit ?? 'words'}`)}
          </AppText>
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
                          ...params,
                          path: [...path, id].join('.'),
                        },
                      })
                    }
                    style={({ pressed }) => [
                      styles.tile,
                      square,
                      covered ? { backgroundColor: fills[level] } : dashed,
                      pressed && { opacity: pressedOpacity },
                    ]}
                  >
                    <AppText weight="bold" muted={!covered}>
                      {number(id)}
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
                            style={[styles.tile, square, { backgroundColor: fills[level] }]}
                          >
                            <AppText weight="bold">{value}</AppText>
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
  crumbs: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.xs },
  crumb: { paddingHorizontal: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legend: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md },
  scale: { maxWidth: '100%' },
  label: { flexShrink: 1 },
  swatch: { width: 14, height: 14, borderRadius: 4 },
  dashed: { borderWidth: 1, borderStyle: 'dashed' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { borderRadius: radii.md, alignItems: 'center', justifyContent: 'center' },
  state: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  center: { textAlign: 'center' },
  section: { gap: spacing.xs },
  footer: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
});

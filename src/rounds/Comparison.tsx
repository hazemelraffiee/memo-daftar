import { Fragment, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { AppText } from '@/components/AppText';
import type { Passages } from '@/passages/PassageProvider';
import { number } from '@/passages/Summary';
import { getSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, radii, spacing } from '@/theme/tokens';

export function useAddress(source: Passages) {
  const { t } = useTranslation('screens');
  return (gid: number) => {
    const row = source.read.index.ayah(gid);
    return t('rangePicker.address', { surah: number(row.surah), ayah: number(row.number) });
  };
}

type Props = { source: Passages; ayah: number };
export function Comparison({ source, ayah, target }: { target: number } & Props) {
  const { colors } = useTheme();
  const { t } = useTranslation('screens');
  const address = useAddress(source);
  const [size] = useState(() =>
    Math.round(22 * Math.max(0.75, Math.min(2, Number(getSetting('quran_font_scale')) || 1))),
  );
  const pair = useMemo(() => source.similar.compare(ayah, target), [source, ayah, target]);
  if (!pair) return <AppText muted>{t('tips.missing')}</AppText>;
  const { first, second, changes } = pair;
  return (
    <View style={{ gap: spacing.xs }} testID={`comparison-${ayah}-${target}`}>
      <AppText variant="caption" muted>
        {t(changes.a.length || changes.b.length ? 'tips.different' : 'tips.same')}
      </AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {(
          [
            [ayah, first, changes.a, 'tips.from'],
            [target, second, changes.b, 'tips.to'],
          ] as const
        ).map(([gid, words, positions, key]) => (
          <View
            key={key}
            style={{
              flexBasis: Math.max(136, size * 6),
              flexGrow: 1,
              flexShrink: 1,
              backgroundColor: colors.surfaceAlt,
              borderRadius: radii.md,
              padding: spacing.sm,
            }}
          >
            <AppText variant="caption" weight="semiBold" style={{ color: colors.primary }}>
              {t(key, { address: address(gid) })}
            </AppText>
            <Text
              testID={`compared-${gid}`}
              allowFontScaling={false}
              style={{
                fontFamily: fonts.quran,
                fontSize: size,
                lineHeight: size * 2,
                direction: 'rtl',
                writingDirection: 'rtl',
                color: colors.text,
              }}
            >
              {words.map(({ gid, gap, body, suffix }, i) => (
                <Fragment key={gid}>
                  {gap}
                  <Text
                    testID={`token-${gid}`}
                    style={
                      positions.includes(i)
                        ? { backgroundColor: colors.weakTint[1], textDecorationLine: 'underline' }
                        : undefined
                    }
                  >
                    {body}
                  </Text>
                  {suffix}
                </Fragment>
              ))}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function Notes({ source, ayah, closest = false }: Props & { closest?: boolean }) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const address = useAddress(source);
  const groups = useMemo(
    () =>
      source.similar.notes(ayah).map((group) => ({ group, related: source.similar.related(ayah, group) })),
    [source, ayah],
  );
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText weight="bold" style={{ color: colors.primary }}>
        {t('tips.marker', { address: address(ayah) })}
      </AppText>
      {groups.map(({ group, related }) => (
        <View key={group.id} style={{ gap: spacing.xs }}>
          <View style={{ borderStartWidth: 3, borderColor: colors.accent, paddingStart: spacing.md }}>
            <AppText variant="caption" weight="semiBold" muted>
              {t('tips.fiction')}
            </AppText>
            <AppText testID={`note-${ayah}-${group.id}`}>{group.note}</AppText>
          </View>
          {!related.length ? (
            <AppText muted>{t(group.members.length === 1 ? 'tips.single' : 'tips.missing')}</AppText>
          ) : null}
          {(closest ? related.slice(0, 1) : related).map(({ gid }) => (
            <Comparison key={gid} source={source} ayah={ayah} target={gid} />
          ))}
        </View>
      ))}
    </View>
  );
}

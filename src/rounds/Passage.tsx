import { FlashList } from '@shopify/flash-list';
import { Fragment, memo, useMemo, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { MISTAKE_TYPES } from '@/domain/mistakeTypes';
import type { Ayah } from '@/domain/ranges';
import { marksAt, selected } from '@/domain/round';
import { tint } from '@/domain/weakness';
import type { Passages } from '@/passages/PassageProvider';
import { number } from '@/passages/Summary';
import { getSetting } from '@/settings/store';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, spacing, withAlpha } from '@/theme/tokens';
import { Comparison, useAddress } from './Comparison';
import type { Session } from './session';
import { slices } from './slices';

interface Base {
  source: Passages;
  session: Session;
  interactive: boolean;
  onMarker?: (ayah: number) => void;
}
const Block = memo(function Block({
  row,
  source,
  session,
  interactive,
  onMarker,
  scores,
  size,
}: Base & { row: Ayah; scores?: Map<number, number>; size: number }) {
  const { colors } = useTheme();
  const { t } = useTranslation('marking');
  const { t: ts } = useTranslation('screens');
  const address = useAddress(source);
  const words = useMemo(() => slices(source.client, row), [source, row]);
  useSyncExternalStore(session.subscribe, () => session.rowKey(row));
  const state = session.read(),
    span = selected(state);
  return (
    <View
      style={{
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderBottomWidth: 1,
        borderColor: colors.border,
      }}
    >
      {row.number === 1 ? (
        <AppText weight="semiBold" style={{ textAlign: 'center', color: colors.primary }}>
          {t('surah', { value: number(row.surah) })}
        </AppText>
      ) : null}
      <Text
        testID={`ayah-${row.gid}`}
        allowFontScaling={false}
        style={{
          fontFamily: fonts.quran,
          direction: 'rtl',
          writingDirection: 'rtl',
          textAlign: 'justify',
          fontSize: size,
          lineHeight: size * 2,
          color: colors.text,
        }}
      >
        {words.map(({ gid, gap, body, suffix }) => {
          const chosen = span && gid >= span.startWord && gid <= span.endWord;
          const marks = marksAt(state, gid),
            last = marks.at(-1);
          const level = tint(scores?.get(gid) ?? 0);
          const backgroundColor = chosen
            ? colors.selection
            : last
              ? withAlpha(MISTAKE_TYPES[last.type].color, 0.3)
              : colors.weakTint[level - 1];
          const badges = [...new Set(marks.filter((m) => m.endWord === gid).map((m) => m.type))];
          return (
            <Fragment key={gid}>
              {chosen && gid > span.startWord && gid > row.startWord ? (
                <Text style={{ backgroundColor: colors.selection }}>{gap}</Text>
              ) : (
                gap
              )}
              <Text
                testID={`word-${gid}`}
                accessibilityRole={interactive ? 'button' : undefined}
                accessibilityLabel={body}
                accessibilityState={{ selected: !!chosen }}
                onPress={interactive ? () => session.send({ kind: 'tap', word: gid }) : undefined}
                suppressHighlighting
                style={{ backgroundColor, color: chosen ? colors.primary : colors.text }}
              >
                {body}
                {badges.map((type) => (
                  <Text
                    key={type}
                    style={{ fontFamily: fonts.ui, fontSize: size * 0.52, color: MISTAKE_TYPES[type].color }}
                  >
                    {MISTAKE_TYPES[type].glyph}
                  </Text>
                ))}
              </Text>
              {suffix}
            </Fragment>
          );
        })}
      </Text>
      {interactive && onMarker && source.similar.notes(row.gid).length ? (
        <Button
          testID={`marker-${row.gid}`}
          label={ts('tips.marker', { address: address(row.gid) })}
          style={{ alignSelf: 'flex-end', borderRadius: 24, backgroundColor: colors.surfaceAlt }}
          onPress={() => onMarker(row.gid)}
        />
      ) : null}
      {!interactive
        ? state.marks
            .filter(
              (m) => m.linkedAyah !== null && m.startWord >= row.startWord && m.startWord <= row.endWord,
            )
            .map((m) => (
              <View key={m.id} style={{ gap: spacing.xs, paddingVertical: spacing.sm }}>
                <AppText weight="semiBold">{ts('tips.linked', { word: number(m.startWord) })}</AppText>
                {m.quranDataVersion === source.version ? (
                  <Comparison source={source} ayah={row.gid} target={m.linkedAyah!} />
                ) : (
                  <AppText muted>{ts('tips.missing')}</AppText>
                )}
              </View>
            ))
        : null}
    </View>
  );
});

export const Passage = memo(function Passage({
  source,
  session,
  start,
  end,
  interactive,
  onMarker,
  weak,
  header,
}: Base & { start: number; end: number; weak: boolean; header?: React.ReactElement }) {
  const { t } = useTranslation('marking');
  const { colors } = useTheme();
  const [first, setFirst] = useState(start);
  const [size] = useState(() =>
    Math.round(28 * Math.max(0.75, Math.min(2, Number(getSetting('quran_font_scale')) || 1))),
  );
  const { index } = source.read;
  const rows = useMemo(
    () => Array.from({ length: end - start + 1 }, (_, i) => index.ayah(start + i)),
    [index, start, end],
  );
  const profileId = session.read().round.profileId;
  const scores = useMemo(
    () => (weak ? source.read.weakness(profileId, start, end) : undefined),
    [weak, source, profileId, start, end],
  );
  const row = index.ayah(first);
  return (
    <View style={{ flex: 1 }}>
      <AppText
        variant="caption"
        weight="semiBold"
        style={{ textAlign: 'center', backgroundColor: colors.surfaceAlt, padding: spacing.xs }}
      >
        {t('position', { surah: number(row.surah), page: number(row.page), juz: number(row.juz) })}
      </AppText>
      <FlashList
        data={rows}
        keyExtractor={(item) => String(item.gid)}
        onViewableItemsChanged={({ viewableItems }) => {
          const top = viewableItems[0];
          if (top) setFirst(top.item.gid);
        }}
        ListHeaderComponent={
          header ??
          (interactive && start > 1 ? (
            <Button
              testID="reveal-previous"
              label={t('previous')}
              onPress={() => session.send({ kind: 'previous' })}
            />
          ) : null)
        }
        ListFooterComponent={
          interactive && end < source.last.gid ? (
            <Button testID="reveal-next" label={t('next')} onPress={() => session.send({ kind: 'next' })} />
          ) : null
        }
        renderItem={({ item }) => (
          <Block
            row={item}
            source={source}
            session={session}
            interactive={interactive}
            onMarker={onMarker}
            scores={scores}
            size={size}
          />
        )}
      />
    </View>
  );
});

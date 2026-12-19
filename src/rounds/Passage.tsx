import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { Fragment, memo, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';
import { AppText } from '@/components/AppText';
import { opener } from '@/components/focus';
import { SwitchRow } from '@/components/SwitchRow';
import { Button } from '@/components/Button';
import { MISTAKE_TYPES } from '@/domain/mistakeTypes';
import type { Ayah } from '@/domain/ranges';
import { marksAt, selected } from '@/domain/round';
import { tint } from '@/domain/weakness';
import type { Passages } from '@/passages/PassageProvider';
import { number } from '@/passages/Summary';
import { passageScale } from '@/settings/passage';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, spacing, markTint } from '@/theme/tokens';
import { Comparison, useAddress } from './Comparison';
import type { Session } from './session';
import { WordDetails } from './WordDetails';
import { shouldAlignSelection } from './selectionScroll';
import { slices } from './slices';

interface Base {
  source: Passages;
  session: Session;
  interactive: boolean;
  onMarker?: (ayah: number, returnFocus: () => void) => void;
}
const Block = memo(function Block({
  row,
  source,
  session,
  interactive,
  onMarker,
  expanded,
  scores,
  size,
}: Base & { expanded: boolean; row: Ayah; scores?: Map<number, number>; size: number }) {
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
              ? markTint(MISTAKE_TYPES[last.type].color)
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
                    style={{ fontFamily: fonts.ui, fontSize: size * 0.52, color: colors.markInk[type] }}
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
          onPress={(event) => onMarker(row.gid, opener(event))}
        />
      ) : null}
      <WordDetails
        words={words}
        session={session}
        interactive={interactive}
        scores={scores}
        size={size}
        expanded={expanded}
      />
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
  listRef,
  individual,
  scale,
}: Base & {
  start: number;
  end: number;
  weak: boolean;
  header?: React.ReactElement;
  listRef?: React.RefObject<FlashListRef<Ayah> | null>;
  individual?: boolean;
  scale?: number;
}) {
  const { t } = useTranslation('marking');
  const { colors } = useTheme();
  const [reviewWords, setExpanded] = useState(false);
  const expanded = individual ?? reviewWords;
  const [first, setFirst] = useState(start);
  const [initialScale] = useState(() => scale ?? passageScale());
  const size = Math.round(28 * (scale ?? initialScale));
  const extraData = useMemo(() => ({ size, expanded }), [size, expanded]);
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
  // FlashList can retain the old header offset after Skip. Use the actual
  // card height so opening the palette never scrolls past the first block.
  const headerHeight = useRef(0);
  function showSelection() {
    const selection = session.read().selection;
    const list = listRef?.current;
    if (!interactive || !selection || !list) return;
    const ayah = source.similar.origin(selection.focus);
    if (ayah === undefined || ayah < start || ayah > end) return;
    const layout = list.getLayout(ayah - start);
    if (!layout) return;
    const top = headerHeight.current + layout.y;
    const offset = list.getAbsoluteLastScrollOffset();
    if (shouldAlignSelection(top, layout.height, offset, list.getWindowSize().height)) {
      list.scrollToOffset({ offset: top, animated: false });
    }
  }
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
        ref={listRef}
        onLoad={showSelection}
        onLayout={showSelection}
        extraData={extraData}
        data={rows}
        keyExtractor={(item) => String(item.gid)}
        onViewableItemsChanged={({ viewableItems }) => {
          const top = viewableItems[0];
          if (top) setFirst(top.item.gid);
        }}
        ListHeaderComponent={
          <View
            onLayout={({ nativeEvent }) => {
              headerHeight.current = nativeEvent.layout.height;
              showSelection();
            }}
          >
            {header}
            {!interactive && (
              <SwitchRow
                testID="individual-toggle"
                title={t('words')}
                value={expanded}
                onValueChange={setExpanded}
              />
            )}
            {interactive && start > 1 ? (
              <Button
                kind="text"
                icon="up"
                testID="reveal-previous"
                label={t('previous')}
                onPress={() => session.send({ kind: 'previous' })}
              />
            ) : null}
          </View>
        }
        ListFooterComponent={
          interactive && end < source.last.gid ? (
            <Button
              kind="text"
              icon="down"
              testID="reveal-next"
              label={t('next')}
              onPress={() => session.send({ kind: 'next' })}
            />
          ) : null
        }
        renderItem={({ item }) => (
          <Block
            expanded={expanded}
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

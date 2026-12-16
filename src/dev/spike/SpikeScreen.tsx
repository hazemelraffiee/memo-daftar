import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { Stack } from 'expo-router';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import { MISTAKE_TYPE_IDS, MISTAKE_TYPES } from '@/domain/mistakeTypes';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';

import { AyahBlock, type HighlightStyle } from './AyahBlock';
import { addMark, AYAT, JUZ, reset, samples, subscribeGlobal, summarize, WORD_COUNT } from './store';

const STYLES: HighlightStyle[] = ['tint', 'tintBadge', 'underline'];
const LISTS = ['flash', 'flat'] as const;
type ListKind = (typeof LISTS)[number];
const LIST_LABEL: Record<ListKind, string> = { flash: 'FlashList', flat: 'FlatList' };
const FONT_SIZE = 24;
// Start of the measured render: module import (navigation) or the last list switch.
const mountStart = { t: performance.now() };
function markMountStart() {
  mountStart.t = performance.now();
}

const keyOf = (i: number) => String(i);
const DATA = AYAT.map((_, i) => i);

export function SpikeScreen() {
  const { t } = useTranslation('dev');
  const { t: ts } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [highlight, setHighlight] = useState<HighlightStyle>('tintBadge');
  const [list, setList] = useState<ListKind>('flash');
  const [mountMs, setMountMs] = useState<number | null>(null);
  const [fps, setFps] = useState<string>('-');
  const flashRef = useRef<FlashListRef<number>>(null);
  const flatRef = useRef<FlatList<number>>(null);
  useSyncExternalStore(subscribeGlobal, () => samples.select.length + samples.mark.length * 100000);

  useEffect(() => {
    requestAnimationFrame(() => setMountMs(performance.now() - mountStart.t));
  }, [list]);
  const switchList = (l: ListKind) => {
    markMountStart();
    setList(l);
  };

  // JS-thread frame rate while the list scrolls.
  const scroll = useRef({ frames: 0, start: 0, running: false, last: 0 });
  const onScroll = useCallback(() => {
    const s = scroll.current;
    s.last = performance.now();
    if (s.running) return;
    s.running = true;
    s.frames = 0;
    s.start = s.last;
    const tick = () => {
      s.frames++;
      const now = performance.now();
      if (now - s.last > 250) {
        s.running = false;
        const secs = (s.last - s.start) / 1000;
        if (secs > 0.3) setFps((s.frames / ((now - s.start) / 1000)).toFixed(0));
        return;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: number }) => <AyahBlock index={item} highlight={highlight} fontSize={FONT_SIZE} />,
    [highlight],
  );

  const jump = (end: boolean) => {
    const index = end ? AYAT.length - 1 : 0;
    if (list === 'flash') flashRef.current?.scrollToIndex({ index, animated: false });
    else flatRef.current?.scrollToIndex({ index, animated: false });
  };

  const sel = summarize(samples.select);
  const mk = summarize(samples.mark);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: ts('spike.title') }} />
      <View style={[styles.panel, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <AppText variant="caption" testID="spike-intro">
          {t('spikeIntro', { ayat: AYAT.length, words: WORD_COUNT, juz: JUZ })}
        </AppText>
        <AppText variant="caption" testID="spike-stats-select">
          {t('stats', sel)}
        </AppText>
        <AppText variant="caption" testID="spike-stats-mark">
          {t('statsMark', mk)}
        </AppText>
        <AppText variant="caption">{t('statsMount', { ms: mountMs?.toFixed(0) ?? '-' })}</AppText>
        <AppText variant="caption" testID="spike-stats-scroll">
          {t('statsScroll', { fps })}
        </AppText>
        <View style={styles.row}>
          {STYLES.map((s) => (
            <Chip key={s} label={t(`styles.${s}`)} on={s === highlight} onPress={() => setHighlight(s)} />
          ))}
        </View>
        <View style={styles.row}>
          {LISTS.map((l) => (
            <Chip key={l} label={LIST_LABEL[l]} on={l === list} onPress={() => switchList(l)} />
          ))}
          <Chip label={t('toStart')} onPress={() => jump(false)} />
          <Chip label={t('toEnd')} onPress={() => jump(true)} />
          <Chip label={t('reset')} onPress={reset} />
        </View>
      </View>

      <View style={styles.flex}>
        {list === 'flash' ? (
          <FlashList
            ref={flashRef}
            data={DATA}
            keyExtractor={keyOf}
            renderItem={renderItem}
            extraData={highlight}
            onScroll={onScroll}
            contentContainerStyle={styles.listContent}
            testID="spike-list"
          />
        ) : (
          <FlatList
            ref={flatRef}
            data={DATA}
            keyExtractor={keyOf}
            renderItem={renderItem}
            extraData={highlight}
            onScroll={onScroll}
            contentContainerStyle={styles.listContent}
            onScrollToIndexFailed={() => undefined}
            windowSize={7}
            testID="spike-list"
          />
        )}
      </View>

      <View
        style={[
          styles.bar,
          {
            borderColor: colors.border,
            backgroundColor: colors.surface,
            paddingBottom: insets.bottom + spacing.sm,
          },
        ]}
      >
        {MISTAKE_TYPE_IDS.map((id) => (
          <Pressable
            key={id}
            onPress={() => addMark(id)}
            style={[styles.type, { borderColor: MISTAKE_TYPES[id].color }]}
            accessibilityRole="button"
            testID={`type-${id}`}
          >
            <AppText weight="bold" style={{ color: MISTAKE_TYPES[id].color }}>
              {MISTAKE_TYPES[id].glyph}
            </AppText>
            <AppText variant="caption" numberOfLines={1}>
              {tm(`mistakeTypes.${id}`)}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.chip,
        {
          borderColor: on ? colors.primary : colors.border,
          backgroundColor: on ? colors.selection : undefined,
        },
      ]}
    >
      <AppText variant="caption" weight={on ? 'semiBold' : 'regular'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  panel: { padding: spacing.sm, borderBottomWidth: 1, gap: 2 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radii.pill, borderWidth: 1 },
  listContent: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  bar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    padding: spacing.sm,
    borderTopWidth: 1,
    justifyContent: 'center',
  },
  type: {
    width: '23%',
    minHeight: 48,
    borderWidth: 1.5,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

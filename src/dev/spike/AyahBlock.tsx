import { memo, useLayoutEffect, useSyncExternalStore } from 'react';
import { StyleSheet, Text } from 'react-native';

import { MISTAKE_TYPES } from '@/domain/mistakeTypes';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts, withAlpha } from '@/theme/tokens';

import { AYAT, ayahVersion, isSelected, marksOf, onAyahCommitted, subscribeAyah, tapWord } from './store';

export type HighlightStyle = 'tint' | 'tintBadge' | 'underline';
const SPACE = ' ';

/** One ayah = one <Text> with one nested, pressable <Text> per word (BRIEF §5). */
export const AyahBlock = memo(function AyahBlock({
  index,
  highlight,
  fontSize,
}: {
  index: number;
  highlight: HighlightStyle;
  fontSize: number;
}) {
  const { colors } = useTheme();
  const version = useSyncExternalStore(
    (l) => subscribeAyah(index, l),
    () => ayahVersion(index),
  );
  useLayoutEffect(() => {
    if (version > 0) onAyahCommitted();
  }, [version]);

  const ayah = AYAT[index];
  if (!ayah) return null;
  return (
    <Text
      style={[styles.ayah, { fontSize, lineHeight: fontSize * 2, color: colors.text }]}
      testID={`ayah-${ayah.key}`}
    >
      {ayah.words.map((word, j) => {
        const w = ayah.first + j;
        const sel = isSelected(w);
        const m = marksOf(w);
        const first = m?.[0];
        const color = first ? MISTAKE_TYPES[first].color : undefined;
        const style = sel
          ? { backgroundColor: colors.selection, color: colors.primary }
          : color
            ? highlight === 'underline'
              ? { textDecorationLine: 'underline' as const, textDecorationColor: color }
              : { backgroundColor: withAlpha(color, 0.3) }
            : undefined;
        return (
          <Text key={j}>
            <Text onPress={() => tapWord(w)} style={style} suppressHighlighting>
              {word}
              {highlight === 'tintBadge' && m?.length ? (
                <Text style={[styles.badge, { fontSize: fontSize * 0.45 }]}>
                  {m.map((tp) => (
                    <Text key={tp} style={{ color: MISTAKE_TYPES[tp].color }}>
                      {MISTAKE_TYPES[tp].glyph}
                    </Text>
                  ))}
                </Text>
              ) : null}
            </Text>
            {SPACE}
          </Text>
        );
      })}
      <Text>{ayah.end}</Text>
    </Text>
  );
});

const styles = StyleSheet.create({
  ayah: { fontFamily: fonts.quran, writingDirection: 'rtl', textAlign: 'justify', paddingVertical: 4 },
  badge: { fontFamily: fonts.ui },
});

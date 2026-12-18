import { useEffect, useRef } from 'react';
import { focusAfterLayout } from '@/components/focus';
import { useTranslation } from 'react-i18next';
import { View, StyleSheet } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { number } from './Summary';

export const windowSize = 8;
type Point = { id: string; total: number };

export function useTrendLabel() {
  const { t } = useTranslation('screens');
  const { t: tm } = useTranslation('marking');
  return (points: Point[], offset?: number) =>
    [
      t('passage.trend'),
      t('passage.order'),
      t('passage.axisNote'),
      ...points.map(({ total }, i) =>
        offset === undefined
          ? number(total)
          : t('passage.point', {
              round: t('passage.round', { value: number(offset + i + 1) }),
              total: tm('total', { value: number(total) }),
            }),
      ),
    ].join(' · ');
}

// Native columns mirror each value and its SVG bar together in RTL.
export function Trend({
  points,
  mini = false,
  offset = 0,
  peak,
}: {
  points: Point[];
  mini?: boolean;
  offset?: number;
  peak?: number;
}) {
  const { colors } = useTheme();
  const label = useTrendLabel();
  const chart = useRef<React.ComponentRef<typeof View>>(null);
  const previous = useRef(offset);
  useEffect(() => {
    if (previous.current !== offset) focusAfterLayout(chart);
    previous.current = offset;
  }, [offset]);
  const height = mini ? 36 : 92;
  const max = Math.max(1, peak ?? 0, ...points.map((p) => p.total));
  if (!points.length) return null;
  return (
    <View
      ref={chart}
      style={mini ? styles.mini : styles.chart}
      accessible={!mini}
      accessibilityRole="image"
      accessibilityLabel={mini ? undefined : label(points, offset)}
      testID={mini ? undefined : 'history-chart'}
    >
      <View style={styles.row} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {points.map(({ id, total }) => {
          const h = total ? Math.max(3, (total * height) / max) : 2;
          const width = mini ? 7 : 24;
          return (
            <View key={id} style={styles.column}>
              {!mini && (
                <AppText variant="caption" weight="semiBold" style={styles.value}>
                  {number(total)}
                </AppText>
              )}
              <Svg width={width} height={height}>
                <Rect
                  y={height - h}
                  width={width}
                  height={h}
                  rx={mini ? 2 : 3}
                  fill={total ? colors.primary : colors.textMuted}
                />
              </Svg>
            </View>
          );
        })}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center' },
  column: { flex: 1, maxWidth: 80, alignItems: 'center', gap: spacing.xs },
  value: { textAlign: 'center' },
  mini: { width: 88 },
  chart: { marginVertical: spacing.sm },
});

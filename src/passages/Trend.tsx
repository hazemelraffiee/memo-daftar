import { useEffect, useRef } from 'react';
import { focusAfterLayout } from '@/components/focus';
import { useTranslation } from 'react-i18next';
import { View, StyleSheet, I18nManager } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { AppText } from '@/components/AppText';
import { useTheme } from '@/theme/ThemeProvider';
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

// Native labels follow layout direction. Mirror the SVG coordinates to match.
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
  const height = 120;
  const max = Math.max(1, peak ?? 0, ...points.map((p) => p.total));
  if (!points.length) return null;
  if (mini)
    return (
      <View
        style={[styles.row, styles.mini]}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {points.map(({ id, total }) => {
          const h = total ? Math.max(3, (24 * total) / max) : 2;
          return (
            <View key={id} style={styles.column}>
              <Svg width={5} height={24}>
                <Rect
                  y={24 - h}
                  width={5}
                  height={h}
                  rx={2}
                  fill={total ? colors.primary : colors.textMuted}
                />
              </Svg>
            </View>
          );
        })}
      </View>
    );
  const last = points.length - 1;
  const coords = points.map(({ total }, i) => ({
    x: `${(100 * ((I18nManager.isRTL ? last - i : i) + 0.5)) / points.length}%` as const,
    y: height - 8 - ((height - 16) * total) / max,
  }));
  return (
    <View
      ref={chart}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label(points, offset)}
      testID="history-chart"
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={styles.row}>
          {points.map(({ id, total }, i) => (
            <View key={id} style={styles.column}>
              <AppText
                variant="caption"
                weight={i === last ? 'bold' : 'regular'}
                style={{ textAlign: 'center', color: i === last ? colors.primary : colors.textMuted }}
              >
                {number(total)}
              </AppText>
            </View>
          ))}
        </View>
        <Svg height={height} width="100%">
          {[8, height / 2, height - 8].map((y) => (
            <Line key={y} x1={0} x2="100%" y1={y} y2={y} stroke={colors.border} strokeDasharray="3 4" />
          ))}
          {coords.map(({ x, y }, i) => {
            const prev = coords[i - 1];
            return (
              prev && (
                <Line
                  key={i}
                  x1={prev.x}
                  y1={prev.y}
                  x2={x}
                  y2={y}
                  stroke={colors.primary}
                  strokeWidth={2.5}
                />
              )
            );
          })}
          {coords.map(({ x, y }, i) => (
            <Circle
              key={i}
              cx={x}
              cy={y}
              r={i === last ? 5 : 3.5}
              fill={i === last ? colors.primary : colors.surface}
              stroke={colors.primary}
              strokeWidth={2}
            />
          ))}
        </Svg>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center' },
  mini: { width: 64 },
});

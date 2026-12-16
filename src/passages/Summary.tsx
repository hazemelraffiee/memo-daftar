import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import type { Address } from '@/domain/ranges';
import { currentLanguage, formatNumber } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import type { Index, Selection } from './selection';

export const number = (n: number) => formatNumber(n, currentLanguage());

export function useRangeLabel(index: Index) {
  const { t } = useTranslation('screens');
  const address = (row: Address) =>
    t('rangePicker.address', { surah: number(row.surah), ayah: number(row.number) });
  return ({ startAyah, endAyah }: Pick<Selection, 'startAyah' | 'endAyah'>) =>
    t('rangePicker.interval', {
      start: address(index.ayah(startAyah)),
      end: address(index.ayah(endAyah)),
    });
}

export function Summary({ range, index }: { range: Selection; index: Index }) {
  const { t } = useTranslation('screens');
  const { colors } = useTheme();
  const label = useRangeLabel(index);
  const minutes = Math.floor(range.estimatedSeconds / 60);
  const seconds = range.estimatedSeconds % 60;
  const duration = [
    minutes && t('rangePicker.minutes', { value: number(minutes) }),
    seconds && t('rangePicker.seconds', { value: number(seconds) }),
  ]
    .filter(Boolean)
    .join(' ');
  return (
    <View
      style={{
        backgroundColor: colors.surfaceAlt,
        padding: spacing.lg,
        borderRadius: radii.lg,
        gap: spacing.xs,
      }}
      accessibilityLiveRegion="polite"
    >
      <AppText weight="semiBold" style={{ color: colors.primary }}>
        {label(range)}
      </AppText>
      <AppText testID="range-estimate">
        {t('rangePicker.estimate', { words: number(range.wordCount), duration })}
      </AppText>
    </View>
  );
}

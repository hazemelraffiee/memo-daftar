import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, withAlpha } from '@/theme/tokens';
import { TestDataLabel } from './TestDataLabel';

export function TestDataBadge({ testID }: { testID?: string }) {
  const { colors } = useTheme();
  return (
    <TestDataLabel
      testID={testID}
      weight="semiBold"
      style={{
        alignSelf: 'flex-start',
        backgroundColor: withAlpha(colors.accent, 0.22),
        borderRadius: radii.pill,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
      }}
    />
  );
}

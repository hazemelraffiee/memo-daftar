import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing, withAlpha } from '@/theme/tokens';
import { AppText } from './AppText';
import { useTranslation } from 'react-i18next';

// The label is shown while the app only has synthetic passage data (docs/DATA-SOURCES.md).
// Real data needs Hazem's per-source approval. Removing the label is a human decision.
// See docs/plans/ux-fix-chain/PLAN.md (HUMAN-GATE H-1).
export const SHOW_TEST_DATA_LABEL = true;

export function showBadge(flag: boolean) {
  return flag;
}

export function TestDataBadge({ testID }: { testID?: string }) {
  const { colors } = useTheme();
  const { t } = useTranslation('screens');
  if (!showBadge(SHOW_TEST_DATA_LABEL)) return null;
  return (
    <AppText
      variant="caption"
      testID={testID}
      weight="semiBold"
      style={{
        alignSelf: 'flex-start',
        backgroundColor: withAlpha(colors.accent, 0.22),
        borderRadius: radii.pill,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
      }}
    >
      {t('rangePicker.test')}
    </AppText>
  );
}

import { useTranslation } from 'react-i18next';
import { AppText, type AppTextProps } from './AppText';

// The label is shown while the app only has synthetic passage data (docs/DATA-SOURCES.md).
// Real data needs Hazem's per-source approval. Removing the label is a human decision.
// See docs/plans/ux-fix-chain/PLAN.md (HUMAN-GATE H-1).
export const SHOW_TEST_DATA_LABEL = true;

export function shouldShowTestDataLabel(flag: boolean) {
  return flag;
}

type Props = Pick<AppTextProps, 'weight' | 'variant' | 'muted' | 'style' | 'testID'> & { color?: string };

export function TestDataLabel({ weight = 'medium', variant = 'caption', color, style, ...props }: Props) {
  const { t } = useTranslation('screens');
  if (!shouldShowTestDataLabel(SHOW_TEST_DATA_LABEL)) return null;
  return (
    <AppText {...props} variant={variant} weight={weight} style={color ? [style, { color }] : style}>
      {t('rangePicker.test')}
    </AppText>
  );
}

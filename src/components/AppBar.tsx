import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { IconButton, type IconButtonProps } from './IconButton';

export function headerIcon(props: IconButtonProps) {
  return <IconButton {...props} />;
}

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: ReactNode;
}
export function AppBar({ title, subtitle, onBack, actions }: Props) {
  const { colors } = useTheme();
  const { t } = useTranslation('common');
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingTop: top,
        minHeight: 60 + top,
        paddingHorizontal: spacing.xs,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
      }}
    >
      {onBack && <IconButton name="back" onPress={onBack} accessibilityLabel={t('back')} />}
      <View style={{ flex: 1, paddingHorizontal: spacing.sm }}>
        <AppText accessibilityRole="header" weight="semiBold" variant="title">
          {title}
        </AppText>
        {subtitle && (
          <AppText variant="caption" muted>
            {subtitle}
          </AppText>
        )}
      </View>
      {actions}
    </View>
  );
}

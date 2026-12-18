import { Pressable, type PressableProps } from 'react-native';
import { currentLanguage, formatNumber } from '@/i18n';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconProps } from './Icon';

export interface IconButtonProps extends IconProps {
  accessibilityLabel: string;
  onPress: NonNullable<PressableProps['onPress']>;
  disabled?: boolean;
  badge?: number;
  testID?: string;
}
export function IconButton({
  accessibilityLabel,
  onPress,
  disabled,
  badge,
  testID,
  ...icon
}: IconButtonProps) {
  const { colors } = useTheme();
  const count = badge === undefined ? undefined : formatNumber(badge, currentLanguage());
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={count ? { text: count } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: minTapTarget,
        height: minTapTarget,
        borderRadius: radii.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? colors.surfaceAlt : undefined,
        opacity: disabled ? 0.38 : 1,
      })}
    >
      <Icon {...icon} />
      {count && (
        <AppText
          variant="caption"
          weight="semiBold"
          style={{
            position: 'absolute',
            top: 0,
            end: 0,
            minWidth: 20,
            textAlign: 'center',
            paddingHorizontal: spacing.xs,
            borderRadius: radii.pill,
            backgroundColor: colors.primary,
            color: colors.onPrimary,
          }}
        >
          {count}
        </AppText>
      )}
    </Pressable>
  );
}

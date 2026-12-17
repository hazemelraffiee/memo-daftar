import { Pressable, StyleSheet, type PressableProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, pressedOpacity, radii, spacing } from '@/theme/tokens';

import { AppText } from './AppText';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  kind?: 'primary' | 'secondary';
  selected?: boolean;
}

export function Button({ label, kind = 'secondary', selected, style, ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const primary = (kind === 'primary' && !rest.disabled) || selected;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected, disabled: !!rest.disabled }}
      {...rest}
      style={(state) => [
        styles.base,
        {
          backgroundColor: primary ? colors.primary : colors.surface,
          borderColor: primary ? (rest.disabled ? colors.onPrimary : colors.primary) : colors.textMuted,
          borderStyle: rest.disabled ? 'dashed' : 'solid',
          opacity: state.pressed ? pressedOpacity : 1,
        },
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      <AppText
        weight="semiBold"
        style={{ color: primary ? colors.onPrimary : rest.disabled ? colors.textMuted : colors.text }}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: minTapTarget,
    minWidth: minTapTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

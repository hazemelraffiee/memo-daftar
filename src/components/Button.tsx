import { useState, type Ref } from 'react';
import { type View, Pressable, StyleSheet, type PressableProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, pressedOpacity, radii, spacing } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { AppText } from './AppText';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  ref?: Ref<React.ComponentRef<typeof View>>;
  label: string;
  kind?: 'primary' | 'secondary' | 'text' | 'danger';
  icon?: IconName;
  full?: boolean;
  selected?: boolean;
}

export function Button({ label, kind = 'secondary', selected, icon, full, style, ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const primary = kind === 'primary' || selected;
  const text = kind === 'text' && !selected;
  const ink = primary
    ? colors.onPrimary
    : text
      ? colors.primary
      : kind === 'danger'
        ? colors.danger
        : colors.text;
  const leading = selected ? 'check' : icon;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...rest}
      accessibilityState={{ ...rest.accessibilityState, selected: !!selected, disabled: !!rest.disabled }}
      onFocus={(event) => {
        setFocused(true);
        rest.onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        rest.onBlur?.(event);
      }}
      style={(state) => [
        styles.base,
        {
          backgroundColor: primary ? colors.primary : text ? undefined : colors.surface,
          borderColor: primary ? colors.primary : kind === 'danger' ? colors.danger : colors.textMuted,
          borderWidth: text ? 0 : 1,
          opacity: rest.disabled ? 0.38 : state.pressed ? pressedOpacity : 1,
        },
        full && { width: '100%' },
        focused && { outlineWidth: 2, outlineOffset: 1, outlineColor: colors.text },
        typeof style === 'function' ? style(state) : style,
      ]}
    >
      {leading && <Icon name={leading} size={20} color={ink} />}
      <AppText weight="semiBold" style={{ color: ink, flexShrink: 1 }}>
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
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

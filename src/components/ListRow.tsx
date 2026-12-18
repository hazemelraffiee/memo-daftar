import { isValidElement, type ReactNode, type ReactElement } from 'react';
import { Pressable, StyleSheet, Switch, type SwitchProps, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

export interface ListRowProps {
  leading?: IconName | ReactElement | null | false;
  title: string;
  accessibilityLabel?: string;
  expanded?: boolean;
  selected?: boolean;
  subtitle?: string;
  trailing?: ReactNode;
  onPress?: () => void;
  destructive?: boolean;
  testID?: string;
  divider?: boolean;
}

export function ListRow({
  leading,
  title,
  accessibilityLabel,
  expanded,
  selected,
  subtitle,
  trailing,
  onPress,
  destructive,
  testID,
  divider,
}: ListRowProps) {
  const { colors } = useTheme();
  const color = destructive ? colors.danger : colors.text;
  const toggle =
    isValidElement<SwitchProps>(trailing) && trailing.type === Switch ? trailing.props : undefined;
  const style = [
    styles.row,
    divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  ];
  const content = (
    <>
      {typeof leading === 'string' ? <Icon name={leading} color={color} /> : leading}
      <View style={{ flex: 1 }}>
        <AppText weight="medium" style={{ color }}>
          {title}
        </AppText>
        {subtitle && (
          <AppText variant="caption" muted>
            {subtitle}
          </AppText>
        )}
      </View>
      {toggle ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {trailing}
        </View>
      ) : trailing === 'chevron' ? (
        <Icon name="chevron" color={colors.textMuted} />
      ) : typeof trailing === 'string' ? (
        <AppText muted style={{ maxWidth: '45%' }}>
          {trailing}
        </AppText>
      ) : (
        trailing
      )}
    </>
  );
  if (!toggle && !onPress)
    return (
      <View testID={testID} style={style}>
        {content}
      </View>
    );
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={toggle ? 'switch' : 'button'}
      disabled={toggle?.disabled}
      accessibilityState={toggle ? { checked: !!toggle.value } : { expanded, selected }}
      onPress={toggle ? () => toggle.onValueChange?.(!toggle.value) : onPress}
      style={({ pressed }) => [style, pressed && { backgroundColor: colors.surfaceAlt }]}
    >
      {content}
    </Pressable>
  );
}
const styles = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingStart: spacing.lg,
    paddingEnd: spacing.sm,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
});

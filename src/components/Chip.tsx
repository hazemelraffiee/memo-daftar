import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing, pressedOpacity } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface Props {
  label: string;
  selected: boolean;
  icon?: IconName;
  onPress: () => void;
  testID?: string;
}
const slop = (minTapTarget - 32) / 2;
export function Chip({ label, selected, icon, onPress, testID }: Props) {
  const { colors } = useTheme();
  const color = selected ? colors.onPrimary : colors.text;
  return (
    <View style={{ paddingVertical: slop, alignSelf: 'flex-start' }}>
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={onPress}
        hitSlop={{ top: slop, bottom: slop }}
        style={({ pressed }) => ({
          minHeight: 32,
          minWidth: minTapTarget,
          flexDirection: 'row',
          gap: spacing.xs,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: radii.pill,
          borderWidth: 1,
          borderColor: selected ? colors.primary : colors.border,
          paddingHorizontal: spacing.md,
          backgroundColor: selected ? colors.primary : colors.surface,
          opacity: pressed ? pressedOpacity : 1,
        })}
      >
        {icon && <Icon name={icon} color={color} size={16} />}
        <AppText weight="medium" variant="caption" style={{ color, flexShrink: 1 }}>
          {label}
        </AppText>
      </Pressable>
    </View>
  );
}

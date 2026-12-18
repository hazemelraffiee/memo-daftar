import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { minTapTarget, radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

interface Props<T extends string | number> {
  options: readonly { value: T; label: string; testID?: string }[];
  value: T;
  onChange: (value: T) => void;
}
const slop = (minTapTarget - 40) / 2;
export function Segmented<T extends string | number>({ options, value, onChange }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', paddingVertical: slop }}>
      {options.map((option, i) => {
        const checked = option.value === value;
        const first = i === 0 ? radii.pill : 0;
        const last = i === options.length - 1 ? radii.pill : 0;
        return (
          <Pressable
            key={option.value}
            testID={option.testID}
            accessibilityRole="radio"
            accessibilityState={{ checked }}
            onPress={() => onChange(option.value)}
            hitSlop={{ top: slop, bottom: slop }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 40,
              minWidth: minTapTarget,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: spacing.xs,
              borderWidth: 1,
              borderStartWidth: i === 0 ? 1 : 0,
              borderColor: colors.border,
              borderTopStartRadius: first,
              borderBottomStartRadius: first,
              borderTopEndRadius: last,
              borderBottomEndRadius: last,
              backgroundColor: checked ? colors.primary : pressed ? colors.surfaceAlt : colors.surface,
            })}
          >
            <AppText
              weight={checked ? 'semiBold' : 'medium'}
              style={{ textAlign: 'center', color: checked ? colors.onPrimary : colors.text }}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

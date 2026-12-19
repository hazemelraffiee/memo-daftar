import { View } from 'react-native';
import { AppText } from '@/components/AppText';
import { profileCheck } from '@/theme/profileColors';
import { useTheme } from '@/theme/ThemeProvider';
import { radii } from '@/theme/tokens';
import { contrast } from '../../scripts/colors/math';

export function Avatar({ name, color, large = false }: { name: string; color: string; large?: boolean }) {
  const { colors } = useTheme();
  const size = large ? 84 : 40;
  const backgroundColor = /^#[0-9a-f]{6}$/i.test(color) ? color : colors.primary;
  // For opaque RGB, at least one of white and black always reaches 4.5:1.
  const ink = contrast(backgroundColor, profileCheck) >= 4.5 ? profileCheck : colors.avatarDarkInk;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radii.pill,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor,
      }}
    >
      <AppText
        allowFontScaling={false}
        variant={large ? 'display' : 'body'}
        weight="bold"
        style={{ color: ink }}
      >
        {Array.from(name.trim())[0]}
      </AppText>
    </View>
  );
}

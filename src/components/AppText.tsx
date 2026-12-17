import type { Ref } from 'react';
import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import { fonts, typeScale } from '@/theme/tokens';

type Variant = keyof typeof typeScale;
type Weight = 'regular' | 'medium' | 'semiBold' | 'bold';

const family: Record<Weight, string> = {
  regular: fonts.ui,
  medium: fonts.uiMedium,
  semiBold: fonts.uiSemiBold,
  bold: fonts.uiBold,
};

export interface AppTextProps extends TextProps {
  ref?: Ref<React.ComponentRef<typeof Text>>;
  variant?: Variant;
  weight?: Weight;
  muted?: boolean;
}

/** UI text. Never use it for Quran text (that uses the KFGQPC font only). */
export function AppText({ variant = 'body', weight = 'regular', muted, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        typeScale[variant],
        { fontFamily: family[weight], color: muted ? colors.textMuted : colors.text, textAlign: 'auto' },
        style,
      ]}
    />
  );
}

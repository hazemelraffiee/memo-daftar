import { Children, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { radii, spacing } from '@/theme/tokens';
import { AppText } from './AppText';

export function Section({ title, children }: { title?: string; children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: spacing.xs }}>
      {title && (
        <AppText variant="caption" weight="semiBold" muted accessibilityRole="header">
          {title}
        </AppText>
      )}
      <View style={{ backgroundColor: colors.surface, borderRadius: radii.lg, overflow: 'hidden' }}>
        {Children.map(Children.toArray(children), (child, i) => (
          <View style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
            {child}
          </View>
        ))}
      </View>
    </View>
  );
}

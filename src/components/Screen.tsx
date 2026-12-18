import { Stack } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';
import { spacing } from '@/theme/tokens';

/** A scrollable screen body with the header title set. */
export function Screen({
  title,
  headerRight,
  headerShown = true,
  footer,
  children,
}: {
  footer?: ReactNode;
  title: string;
  headerShown?: boolean;
  headerRight?: () => ReactNode;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <>
      <Stack.Screen options={{ title, headerRight, headerShown }} />
      <SafeAreaView
        edges={headerShown ? ['bottom'] : ['top', 'bottom']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
        >
          {children}
        </ScrollView>
        {footer}
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
});

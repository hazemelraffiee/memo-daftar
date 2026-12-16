import { reloadAppAsync } from 'expo';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { initI18n, syncDirection } from '@/i18n';
import { PassageProvider } from '@/passages/PassageProvider';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

// Language must be known before anything renders; direction needs a reload on Android.
const language = initI18n();
const needsReload = syncDirection(language);

function ThemedStack() {
  const { colors, scheme } = useTheme();
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.uiSemiBold },
          contentStyle: { backgroundColor: colors.background },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (needsReload) void reloadAppAsync('layout direction changed');
  }, []);
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <PassageProvider>
          <ThemedStack />
        </PassageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

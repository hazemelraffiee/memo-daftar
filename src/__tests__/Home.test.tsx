import { render, screen } from '@testing-library/react-native';

import Home from '@/app/index';
import { initI18n, resources } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  Stack: { Screen: () => null },
}));

it.each(['ar', 'en'] as const)('shows only localized UI copy in the %s Home header', async (lang) => {
  setSetting('language', lang);
  initI18n();
  await render(
    <ThemeProvider>
      <Home />
    </ThemeProvider>,
  );

  const { appName, tagline, sampleNumber } = resources[lang].common;
  const number = lang === 'ar' ? '٦٬٢٣٦' : '6,236';
  expect(screen.getByTestId('home-hero')).toHaveTextContent(
    appName + tagline + sampleNumber.replace('{{value}}', number),
    { exact: true },
  );
});

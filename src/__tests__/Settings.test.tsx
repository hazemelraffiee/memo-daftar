import { render, screen } from '@testing-library/react-native';
import SettingsScreen from '@/app/settings';
import { initI18n, resources } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  Link: ({ children }: { children: React.ReactNode }) => children,
}));
jest.mock('@/passages/PassageProvider', () => ({ usePassages: () => ({}) }));

it.each(['ar', 'en'] as const)('exposes all Settings section headings in %s', async (lang) => {
  setSetting('language', lang);
  initI18n();
  const { settings, screens } = resources[lang];
  await render(
    <ThemeProvider>
      <SettingsScreen />
    </ThemeProvider>,
  );
  const headers = screen.getAllByRole('header');
  const titles = [
    settings.language,
    settings.theme,
    screens.tips.setting,
    settings.earlier,
    settings.size,
    settings.visible,
  ];
  expect(headers).toHaveLength(titles.length);
  titles.forEach((title, index) => expect(headers[index]).toHaveTextContent(title));
});

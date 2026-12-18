import { previewFlags } from '@/dev/previewFlags';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { reloadAppAsync } from 'expo';
import { Alert } from 'react-native';
import SettingsScreen from '@/app/settings';
import { initI18n, resources } from '@/i18n';
import { getSetting, setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn(async () => {}) }));
jest.mock('@/passages/PassageProvider', () => ({ usePassages: () => ({}) }));

beforeEach(() => {
  setSetting('language', 'en');
  initI18n();
});
afterEach(() => jest.restoreAllMocks());

const openSettings = () =>
  render(
    <ThemeProvider>
      <SettingsScreen />
    </ThemeProvider>,
  );

it.each(['ar', 'en'] as const)('exposes all Settings section headings in %s', async (lang) => {
  setSetting('language', lang);
  initI18n();
  const { settings, screens, common } = resources[lang];
  await openSettings();
  const headers = screen.getAllByRole('header');
  const titles = [
    settings.appearance,
    settings.language,
    settings.theme,
    settings.size,
    settings.listening,
    settings.visible,
    settings.data,
    common.devSection,
  ];
  expect(headers).toHaveLength(titles.length);
  titles.forEach((title, index) => expect(headers[index]).toHaveTextContent(title));
  for (const name of [screens.tips.setting, settings.earlier])
    expect(screen.getByRole('switch', { name })).toBeVisible();
  expect(screen.getByTestId('settings-test-data')).toHaveTextContent(screens.rangePicker.test);
  expect(screen.getByTestId(`settings-lang-${lang}`)).toBeChecked();
});

it('saves the theme immediately and reloads only after language confirmation', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await openSettings();
  for (const theme of ['dark', 'light', 'system']) {
    const segment = screen.getByTestId(`settings-theme-${theme}`);
    await fireEvent.press(segment);
    expect(segment).toBeChecked();
    expect(getSetting('theme')).toBe(theme);
  }
  await fireEvent.press(screen.getByTestId('settings-lang-en'));
  expect(alert).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('settings-lang-ar'));
  expect(getSetting('language')).toBe('en');
  expect(reloadAppAsync).not.toHaveBeenCalled();
  alert.mock.calls[0]![2]![1]!.onPress!();
  expect(getSetting('language')).toBe('ar');
  expect(reloadAppAsync).toHaveBeenCalledTimes(1);
});

it.each([
  ['tips-switch', 'tips_enabled'],
  ['weak-switch', 'show_weak_spots_default'],
] as const)('toggles and saves %s in both directions', async (id, key) => {
  await openSettings();
  const row = screen.getByTestId(id);
  expect(row).toBeChecked();
  await fireEvent.press(row);
  expect(row).not.toBeChecked();
  expect(getSetting(key)).toBe('false');
  await fireEvent.press(row);
  expect(row).toBeChecked();
  expect(getSetting(key)).toBe('true');
});

it('opens each data destination', async () => {
  await openSettings();
  for (const route of ['profiles', 'backup', 'about']) {
    await fireEvent.press(screen.getByTestId(`settings-${route}`));
    expect(mockPush).toHaveBeenLastCalledWith(`/settings/${route}`);
  }
});

it.each(['0', '1'])('respects the release developer flag %s', async (flag) => {
  jest.replaceProperty(previewFlags, 'development', false);
  jest.replaceProperty(previewFlags, 'showDev', flag);
  jest.replaceProperty(previewFlags, 'synthetic', '1');
  await openSettings();
  for (const id of ['home-spike', 'synthetic-counts']) {
    if (flag === '1') expect(screen.getByTestId(id)).toBeVisible();
    else expect(screen.queryByTestId(id)).toBeNull();
  }
});

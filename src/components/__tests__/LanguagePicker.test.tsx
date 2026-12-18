import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { reloadAppAsync } from 'expo';
import { Alert } from 'react-native';
import { initI18n, resources } from '@/i18n';
import { getSetting, setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { LanguagePicker } from '../LanguagePicker';

jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn() }));

afterEach(() => {
  jest.restoreAllMocks();
});

it('explains how to apply the saved language when restart fails', async () => {
  setSetting('language', 'en');
  initI18n();
  const alert = jest.spyOn(Alert, 'alert');
  jest.mocked(reloadAppAsync).mockRejectedValueOnce(new Error('restart failed'));
  await render(
    <ThemeProvider>
      <LanguagePicker />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByTestId('settings-lang-ar'));
  alert.mock.calls[0]![2]![1]!.onPress!();
  const { languageReloadFailedTitle, languageReloadFailed } = resources.en.settings;
  await waitFor(() => expect(alert).toHaveBeenCalledWith(languageReloadFailedTitle, languageReloadFailed));
  expect(getSetting('language')).toBe('ar');
});

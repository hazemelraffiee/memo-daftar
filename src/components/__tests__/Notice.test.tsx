import { fireEvent, render, screen } from '@testing-library/react-native';
import { initI18n, resources } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Loading, Notice } from '../Notice';

const mockDismissTo = jest.fn();
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => ({ dismissTo: mockDismissTo }),
}));

describe.each(['en', 'ar'] as const)('notices in %s', (lang) => {
  const { notice, home } = resources[lang].screens;
  beforeEach(() => {
    mockDismissTo.mockClear();
    setSetting('language', lang);
    initI18n();
  });

  it('labels the spinner and displays the loading text', async () => {
    await render(
      <ThemeProvider>
        <Loading />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('loading')).toHaveProp('accessibilityLiveRegion', 'polite');
    expect(screen.getByLabelText(notice.loading)).toBeOnTheScreen();
    expect(screen.getByText(notice.loading)).toBeVisible();
  });

  it.each(['error', 'missing', 'profile', 'version', 'stale'] as const)(
    'explains %s and offers Home',
    async (reason) => {
      await render(
        <ThemeProvider>
          <Notice reason={reason} />
        </ThemeProvider>,
      );
      expect(screen.getByRole('header')).toHaveTextContent(notice.title);
      expect(screen.getByRole('alert')).toHaveTextContent(notice[reason]);
      await fireEvent.press(screen.getByRole('button', { name: home.title }));
      expect(mockDismissTo).toHaveBeenCalledWith('/');
    },
  );
});

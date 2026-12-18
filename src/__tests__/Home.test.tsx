import * as provider from '@/passages/PassageProvider';
import { version as syntheticVersion } from '../../scripts/data/synthetic.json';
import About from '@/app/settings/about';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Home from '@/app/index';
import Onboarding from '@/app/onboarding';
import Editor from '@/app/settings/profile';
import Profiles from '@/app/settings/profiles';
import { profiles } from '@/db/profiles';
import { profile, setting } from '@/db/schema';
import { getUserDb } from '@/db/user';
import { initI18n, resources } from '@/i18n';
import { getSetting, setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

let mockId: string | undefined;
const mockRedirect = jest.fn();
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  Stack: { Screen: () => null },
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({ id: mockId }),
  useRouter: () => ({ canGoBack: () => true, back: jest.fn() }),
}));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));
jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn(async () => {}) }));

beforeEach(() => {
  mockId = undefined;
  mockRedirect.mockClear();
  getUserDb().delete(profile).run();
  getUserDb().delete(setting).run();
  setSetting('language', 'en');
  initI18n();
});

afterEach(() => {
  jest.restoreAllMocks();
});

it.each(['ar', 'en'] as const)(
  'creates the first profile in %s, then returns directly to Home',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const { screens } = resources[lang];
    await render(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    expect(mockRedirect).toHaveBeenCalledWith('/onboarding');
    await screen.rerender(
      <ThemeProvider>
        <Onboarding />
      </ThemeProvider>,
    );
    expect(screen.getByTestId(`settings-lang-${lang}`)).toBeSelected();
    const field = screen.getByLabelText(screens.profiles.name);
    await fireEvent.changeText(field, '   ');
    expect(screen.getByTestId('onboarding-create')).toBeDisabled();
    await fireEvent.changeText(field, '  نور  ');
    await fireEvent.press(screen.getByTestId('onboarding-create'));
    expect(mockRedirect).toHaveBeenCalledWith('/');
    await screen.rerender(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('current-name')).toHaveTextContent('نور');
    expect(screen.getByText(screens.home.empty)).toBeOnTheScreen();
    expect(screen.getByTestId('home-spike')).toBeOnTheScreen();
    expect(screen.queryByTestId('home-new-round')).toBeNull();
  },
);

it('preserves the draft only on confirmed language change', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await render(
    <ThemeProvider>
      <Onboarding />
    </ThemeProvider>,
  );
  await fireEvent.changeText(screen.getByTestId('profile-name'), 'Draft');
  await fireEvent.press(screen.getByTestId('settings-lang-ar'));
  expect(getSetting('language')).toBe('en');
  expect(getSetting('onboarding_name')).toBeNull();
  alert.mock.calls[0]![2]![1]!.onPress!();
  expect(getSetting('language')).toBe('ar');
  expect(getSetting('onboarding_name')).toBe('Draft');
});

it('switches in one tap, omits archived profiles and offers restore', async () => {
  const store = profiles();
  const first = store.add('First', store.read().nextColor).current!;
  const hidden = store.add('Hidden', store.read().nextColor).current!;
  store.add('Third', store.read().nextColor);
  store.archive(hidden);
  await render(
    <ThemeProvider>
      <Home />
    </ThemeProvider>,
  );
  expect(screen.queryByText('Hidden')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Switch to First'));
  expect(screen.getByTestId('current-name')).toHaveTextContent('First');
  expect(getSetting('current_profile_id')).toBe(first.id);
  await screen.rerender(
    <ThemeProvider>
      <Profiles />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByText('Restore'));
  expect(store.read().archived).toHaveLength(0);
});

it('protects the last profile and confirms deletion with the localized loss count', async () => {
  setSetting('language', 'ar');
  initI18n();
  const store = profiles();
  mockId = store.add('A', store.read().nextColor).current!.id;
  const alert = jest.spyOn(Alert, 'alert');
  await render(
    <ThemeProvider>
      <Editor />
    </ThemeProvider>,
  );
  expect(screen.queryByTestId('profile-archive')).toBeNull();
  expect(screen.queryByTestId('profile-delete')).toBeNull();
  store.add('B', store.read().nextColor);
  await screen.rerender(
    <ThemeProvider>
      <Editor key="reopen" />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByTestId('profile-delete'));
  expect(alert.mock.calls[0]![1]).toContain('٠');
  expect(store.read().active).toHaveLength(2);
});

it('edits the name and color together', async () => {
  const store = profiles();
  mockId = store.add('A', store.read().nextColor).current!.id;
  await render(
    <ThemeProvider>
      <Editor />
    </ThemeProvider>,
  );
  await fireEvent.changeText(screen.getByTestId('profile-name'), 'Test');
  await fireEvent.press(screen.getByTestId('color-plum'));
  await fireEvent.press(screen.getByTestId('profile-save'));
  expect(store.read().current).toMatchObject({ name: 'Test', color: '#815188' });
});

it('distinguishes namesakes on Home and archived actions, even with identical colors', async () => {
  const store = profiles();
  const a = store.add('Noor', '#123456').current!;
  const b = store.add('Noor', '#123456').current!;
  store.add('Mira', '#123456');
  await render(
    <ThemeProvider>
      <Home />
    </ThemeProvider>,
  );
  expect(screen.getByLabelText('Switch to Noor (1)')).toBeVisible();
  expect(screen.getByLabelText('Switch to Noor (2)')).toBeVisible();
  store.archive(b);
  store.archive(a);
  await screen.rerender(
    <ThemeProvider>
      <Profiles />
    </ThemeProvider>,
  );
  expect(screen.getByLabelText('Restore Noor (1)')).toBeVisible();
  await fireEvent.press(screen.getByLabelText('Restore Noor (2)'));
  expect(store.read().archived.map((p) => p.id)).toEqual([a.id]);
});

it('shows focus and selected state without hue and provides large underlined links', async () => {
  await render(
    <ThemeProvider>
      <Editor />
    </ThemeProvider>,
  );
  const input = screen.getByTestId('profile-name');
  await fireEvent(input, 'focus');
  expect(input).toHaveStyle({ borderWidth: 3 });
  const blue = screen.getByTestId('color-blue');
  await fireEvent(blue, 'focus');
  expect(blue).toHaveStyle({ outlineWidth: 2 });
  await fireEvent.press(blue);
  expect(blue).toBeChecked();
  expect(screen.getByText('✓')).toHaveProp('allowFontScaling', false);
  await screen.rerender(
    <ThemeProvider>
      <About />
    </ThemeProvider>,
  );
  const links = screen.getAllByRole('link');
  expect(links).toHaveLength(2);
  for (const link of links)
    expect(link).toHaveStyle({ minHeight: 48, minWidth: 48, textDecorationLine: 'underline' });
});

it.each(['ar', 'en'] as const)(
  'distinguishes preview data and offers offline notices in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const copy = resources[lang].settings;
    const source = jest.spyOn(provider, 'usePassages').mockReturnValue(null);
    const about = () => (
      <ThemeProvider>
        <About />
      </ThemeProvider>
    );
    await render(about());
    for (const line of [copy.noData, copy.privacy, copy.systemBackup, copy.sharing, copy.creditTanzil])
      expect(screen.getByText(line)).toBeVisible();
    await fireEvent.press(screen.getByTestId('about-notices'));
    expect(screen.getByText(/ELECTRONIC END-USER LICENSE AGREEMENT/)).toBeVisible();
    expect(screen.getByText(/SIL OPEN FONT LICENSE Version 1.1/i)).toBeVisible();
    expect(screen.getByText(/drizzle-orm .*Apache-2.0/)).toBeVisible();
    source.mockReturnValue('loading');
    await screen.rerender(about());
    expect(screen.queryByText(copy.noData)).toBeNull();
    expect(screen.getByText(copy.syntheticData.replace('{{version}}', syntheticVersion))).toBeVisible();
  },
);

it('shows a passage alert only when opening the data fails', async () => {
  profiles().add('Noor', '#111111');
  const source = jest.spyOn(provider, 'usePassages').mockReturnValue('error');
  const view = () => (
    <ThemeProvider>
      <Home />
    </ThemeProvider>
  );
  await render(view());
  expect(screen.getByTestId('home-data-error')).toHaveTextContent(resources.en.screens.home.dataError);
  expect(screen.getByRole('alert')).toBeVisible();
  for (const state of [null, 'loading'] as const) {
    source.mockReturnValue(state);
    await screen.rerender(view());
    expect(screen.queryByTestId('home-data-error')).toBeNull();
  }
});

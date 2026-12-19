import * as provider from '@/passages/PassageProvider';
import { version as syntheticVersion } from '../../scripts/data/synthetic.json';
import About from '@/app/settings/about';
import { recoverySource } from '../../test/recovery';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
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
import { profileColors } from '@/theme/profileColors';
import { ThemeProvider } from '@/theme/ThemeProvider';

let mockId: string | undefined;
const mockPush = jest.fn();
const mockDismiss = jest.fn();
const mockRedirect = jest.fn();
jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ bottom: 0 }),
}));
jest.mock('expo-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => children,
  Stack: {
    Screen: ({ options }: { options?: { headerRight?: () => React.ReactNode } }) =>
      options?.headerRight?.() ?? null,
  },
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => ({ id: mockId }),
  useRouter: () => ({ canGoBack: () => true, back: jest.fn(), push: mockPush, dismissTo: mockDismiss }),
}));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));
jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn(async () => {}) }));

beforeEach(() => {
  mockId = undefined;
  mockRedirect.mockClear();
  mockPush.mockClear();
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
    expect(screen.getByTestId(`settings-lang-${lang}`)).toBeChecked();
    expect(
      screen.getByRole('header', { name: lang === 'ar' ? 'من يحفظ؟' : 'Who is memorizing?' }),
    ).toBeVisible();
    expect(screen.getByText(screens.onboarding.hint)).toBeVisible();
    expect(
      screen.getByText(
        lang === 'ar'
          ? 'محفوظ على هذا الهاتف. بلا حساب ولا خادم.'
          : 'Saved on this phone. No account, no server.',
      ),
    ).toBeVisible();
    expect(screen.getByTestId('icon-lock')).toBeVisible();
    expect(screen.queryByTestId('home-spike')).toBeNull();
    await fireEvent.press(screen.getByRole('link', { name: screens.onboarding.backups }));
    expect(mockPush).toHaveBeenCalledWith('/settings/backup');
    await fireEvent.press(screen.getByTestId('color-plum'));
    expect(screen.getByTestId('color-plum')).toBeChecked();
    expect(screen.getByTestId('onboarding-create')).toHaveAccessibleName(screens.onboarding.create);
    expect(screen.getByText(screens.onboarding.nameRequired)).toBeVisible();
    const field = screen.getByLabelText(screens.profiles.name);
    await fireEvent.changeText(field, '   ');
    expect(screen.getByTestId('onboarding-create')).toBeDisabled();
    expect(screen.getByText(screens.onboarding.nameRequired)).toBeVisible();
    expect(screen.getByTestId('onboarding-create')).toHaveProp(
      'accessibilityHint',
      screens.onboarding.nameRequired,
    );
    await fireEvent.changeText(field, '  نور  ');
    expect(screen.queryByText(screens.onboarding.nameRequired)).toBeNull();
    expect(screen.getByTestId('onboarding-create')).toBeEnabled();
    expect(screen.getByTestId('onboarding-create').props.accessibilityHint).toBeUndefined();
    await fireEvent.press(screen.getByTestId('onboarding-create'));
    expect(profiles().read().current?.color).toBe(profileColors.plum);
    expect(mockRedirect).toHaveBeenCalledWith('/');
    await screen.rerender(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('current-name')).toHaveTextContent('نور');
    await fireEvent.press(screen.getByTestId('home-reciter'));
    expect(screen.getByText(lang === 'ar' ? 'عدد مرّات التسميع: ٠' : 'Rounds: 0')).toBeVisible();
    await fireEvent.press(screen.getByTestId('home-add-reciter'));
    expect(mockPush).toHaveBeenCalledWith('/settings/profile');
    expect(screen.queryByTestId('home-spike')).toBeNull();
    expect(screen.queryByTestId('home-new-round')).toBeNull();
    expect(screen.queryByTestId('home-first-run')).toBeNull();
  },
);

it.each([Onboarding, Editor])('submits only nonblank names with Done in %p', async (Form) => {
  const alert = jest.spyOn(Alert, 'alert');
  await render(
    <ThemeProvider>
      <Form />
    </ThemeProvider>,
  );
  const field = screen.getByTestId('profile-name');
  expect(field).toHaveProp('maxLength', 40);
  expect(field).toHaveProp('autoCapitalize', 'words');
  expect(field).toHaveProp('submitBehavior', 'blurAndSubmit');
  await fireEvent.changeText(field, '   ');
  await fireEvent(field, 'submitEditing');
  expect(alert).not.toHaveBeenCalled();
  expect(profiles().read().active).toHaveLength(0);
  await fireEvent.changeText(field, '  Noor  ');
  await fireEvent(field, 'submitEditing');
  expect(
    profiles()
      .read()
      .active.map((p) => p.name),
  ).toEqual(['Noor']);
});

it('explains disabled Save and removes the hint when a name is entered', async () => {
  mockId = profiles().add('First', '#123456').current!.id;
  await render(
    <ThemeProvider>
      <Editor />
    </ThemeProvider>,
  );
  const field = screen.getByTestId('profile-name');
  const save = screen.getByTestId('profile-save');
  const reason = resources.en.screens.profiles.nameRequired;
  await fireEvent.changeText(field, ' ');
  expect(save).toBeDisabled();
  expect(save).toHaveProp('accessibilityHint', reason);
  expect(screen.getByText(reason)).toBeVisible();
  await fireEvent.changeText(field, 'New');
  expect(save).toBeEnabled();
  expect(save.props.accessibilityHint).toBeUndefined();
  expect(screen.queryByText(reason)).toBeNull();
  await fireEvent(field, 'submitEditing');
  expect(profiles().read().current).toMatchObject({ id: mockId, name: 'New' });
});

it.each(['archive', 'delete'])('warns only when %s changes the current profile', async (action) => {
  const store = profiles();
  const other = store.add('First', '#123456').current!;
  const current = store.add('Second', '#123456').current!;
  const alert = jest.spyOn(Alert, 'alert');
  const warning = resources.en.screens.profiles.currentWarning;
  mockId = current.id;
  await render(
    <ThemeProvider>
      <Editor />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByTestId(`profile-${action}`));
  expect(alert.mock.calls[0]![1]).toContain(`\n${warning}`);
  mockId = other.id;
  await screen.rerender(
    <ThemeProvider>
      <Editor key="other" />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByTestId(`profile-${action}`));
  expect(alert.mock.calls[1]![1]).not.toContain(warning);
});

it('switches namesakes in Profiles and moves Current to the selected row', async () => {
  const store = profiles();
  const first = store.add('Noor', '#123456').current!;
  const hidden = store.add('Hidden', '#123456').current!;
  store.archive(hidden);
  const second = store.add('Noor', '#123456').current!;
  await render(
    <ThemeProvider>
      <Profiles />
    </ThemeProvider>,
  );
  const currentRow = (id: string) => within(screen.getByTestId(`edit-${id}`));
  expect(currentRow(second.id).getByText('Current')).toBeVisible();
  expect(currentRow(first.id).queryByText('Current')).toBeNull();
  expect(currentRow(first.id).getByText('Rounds: 0')).toBeVisible();
  expect(screen.queryByTestId(`edit-${hidden.id}`)).toBeNull();
  await fireEvent.press(screen.getByTestId(`edit-${first.id}`));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/settings/profile', params: { id: first.id } });
  const edit = async (id: string) => {
    mockId = id;
    await screen.rerender(
      <ThemeProvider>
        <Editor key={id} />
      </ThemeProvider>,
    );
  };
  for (const p of [hidden, second]) {
    await edit(p.id);
    expect(screen.queryByTestId(`use-${p.id}`)).toBeNull();
  }
  await edit(first.id);
  const use = screen.getByTestId(`use-${first.id}`);
  expect(use).toHaveAccessibleName('Listen to Noor (1) now');
  await fireEvent.press(use);
  expect(store.read().current?.id).toBe(first.id);
  expect(mockDismiss).toHaveBeenCalledWith('/');
  expect(screen.queryByTestId(`use-${first.id}`)).toBeNull();
  await edit(second.id);
  expect(screen.getByTestId(`use-${second.id}`)).toBeVisible();
  await screen.rerender(
    <ThemeProvider>
      <Profiles />
    </ThemeProvider>,
  );
  expect(currentRow(first.id).getByText('Current')).toBeVisible();
  expect(currentRow(first.id).getByText('Noor (1)')).toBeVisible();
  expect(currentRow(second.id).queryByText('Current')).toBeNull();
});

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

it('switches from the sheet, omits archived profiles and offers restore', async () => {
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
  expect(screen.queryByTestId('home-reciter-sheet')).toBeNull();
  await fireEvent.press(screen.getByTestId('home-reciter'));
  expect(screen.getByTestId('home-reciter-sheet')).toBeVisible();
  expect(screen.getByLabelText('Switch to Third')).toBeSelected();
  expect(screen.queryByText('Hidden')).toBeNull();
  await fireEvent.press(screen.getByLabelText('Switch to First'));
  expect(screen.getByTestId('current-name')).toHaveTextContent('First');
  expect(screen.queryByTestId('home-reciter-sheet')).toBeNull();
  expect(getSetting('current_profile_id')).toBe(first.id);
  await screen.rerender(
    <ThemeProvider>
      <Profiles />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByTestId('profiles-archived'));
  await fireEvent.press(screen.getByText('Restore'));
  expect(screen.queryByTestId('profiles-archived')).toBeNull();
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
  expect(screen.getByTestId('profile-delete')).toHaveTextContent('حذف الحافظ · عدد مرّات التسميع: ٠');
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
  await fireEvent.press(screen.getByTestId('home-reciter'));
  expect(screen.getByLabelText('Switch to Noor (1)')).toBeVisible();
  expect(screen.getByLabelText('Switch to Noor (2)')).toBeVisible();
  store.archive(b);
  store.archive(a);
  await screen.rerender(
    <ThemeProvider>
      <Profiles />
    </ThemeProvider>,
  );
  await fireEvent.press(screen.getByTestId('profiles-archived'));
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
  expect(within(blue).getByTestId('icon-check')).toBeVisible();
  expect(screen.getAllByTestId('icon-check')).toHaveLength(1);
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

describe('round recovery', () => {
  let source: provider.Passages;
  beforeAll(() => {
    source = recoverySource();
  });
  afterAll(() => source.client.closeSync());

  it('opens Settings from the gear and Manage from the single-reciter sheet', async () => {
    profiles().add('Noor', '#111111');
    await render(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    const gear = screen.getByRole('button', { name: 'Settings' });
    expect(gear).toHaveProp('testID', 'home-settings');
    await fireEvent.press(gear);
    expect(mockPush).toHaveBeenCalledWith('/settings');
    expect(screen.queryByTestId('home-profiles')).toBeNull();
    await fireEvent.press(screen.getByTestId('home-reciter'));
    await fireEvent.press(screen.getByTestId('home-profiles'));
    expect(mockPush).toHaveBeenLastCalledWith('/settings/profiles');
    expect(screen.queryByTestId('home-reciter-sheet')).toBeNull();
  });

  it('offers New round, history, restart and weak spots for the current reciter', async () => {
    const { id: profileId } = profiles().add('Noor', '#111111').current!;
    const round = source.store.start(profileId, 55, 56, Date.UTC(2026, 5, 12, 12));
    round.dispatch({ kind: 'finish' });
    jest.spyOn(provider, 'usePassages').mockReturnValue(source);
    await render(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    expect(screen.queryByTestId('home-continue')).toBeNull();
    expect(screen.getAllByText(resources.en.screens.rangePicker.test)).toHaveLength(1);
    await fireEvent.press(screen.getByTestId('home-new-round'));
    expect(mockPush).toHaveBeenLastCalledWith('/range-picker');
    const row = screen.getByTestId('home-passage-0');
    expect(within(row).getByText(/2026.*Mistakes · 0/)).toBeVisible();
    await fireEvent.press(row);
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/passage/[passageId]',
      params: { passageId: round.state.round.passageId },
    });
    const again = screen.getByTestId('home-passage-0-again');
    expect(again).toHaveAccessibleName('Start again');
    await fireEvent.press(again);
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/range-picker',
      params: { startAyah: 55, endAyah: 56 },
    });
    await fireEvent.press(screen.getByTestId('home-weak'));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/weak-spots',
      params: { profileId, version: source.version },
    });
    expect(mockPush).toHaveBeenCalledTimes(4);
  });

  async function openHome(blocked = false) {
    const { id } = profiles().add('Noor', '#111111').current!;
    const handle = source.store.start(id, 55, 56);
    handle.dispatch({ kind: 'tap', word: 55 });
    handle.dispatch({ kind: 'toggle', type: 'forgot' });
    jest
      .spyOn(provider, 'usePassages')
      .mockReturnValue(blocked ? { ...source, version: 'different' } : source);
    await render(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    return handle.state.round.id;
  }

  it.each([
    ['en', 'From 1:55 to 2:1 · Mistakes · 1'],
    ['ar', 'من ⁦١:٥٥⁩ إلى ⁦٢:١⁩ · الأخطاء · ١'],
  ] as const)('shows the saved range and total in %s', async (language, caption) => {
    setSetting('language', language);
    initI18n();
    const roundId = await openHome();
    expect(screen.getAllByText(resources[language].screens.rangePicker.test)).toHaveLength(1);
    expect(screen.getByTestId('home-new-round')).toBeEnabled();
    await fireEvent.press(screen.getByTestId('home-continue'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/round/listen', params: { roundId } });
    expect(screen.getByTestId('home-continue-context')).toHaveTextContent(caption);
    expect(screen.getByTestId('home-continue')).toBeVisible();
  });

  it('still offers Continue when the passage cannot be resolved', async () => {
    jest.spyOn(source.read, 'passageFor').mockReturnValue(undefined);
    await openHome();
    expect(screen.queryByTestId('home-continue-context')).toBeNull();
    expect(screen.getByTestId('home-continue')).toBeVisible();
  });

  it('keeps a blocked round on cancel and refreshes Home only after confirmed deletion', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    const id = await openHome(true);
    const key = `round_weak_${id}` as const;
    setSetting(key, 'true');
    const { marking, common, screens } = resources.en;
    expect(screen.getByText(marking.blocked)).toBeVisible();
    expect(screen.getByText(marking.blockedExplain)).toBeVisible();
    expect(screen.queryByTestId('home-continue')).toBeNull();
    const press = () => fireEvent.press(screen.getByTestId('home-blocked-delete'));
    await press();
    expect(alert).toHaveBeenCalledWith(marking.delete, marking.confirm, [
      { text: common.cancel, style: 'cancel' },
      { text: marking.delete, style: 'destructive', onPress: expect.any(Function) },
    ]);
    alert.mock.calls[0]![2]![0]!.onPress?.();
    expect(source.store.load(id)).toBeDefined();
    expect(getSetting(key)).toBe('true');
    await press();
    await act(() => alert.mock.calls[1]![2]![1]!.onPress!());
    expect(source.store.load(id)).toBeUndefined();
    expect(getSetting(key)).toBeNull();
    expect(screen.getByTestId('home-new-round')).toBeVisible();
    expect(screen.getByTestId('home-first-run')).toHaveTextContent(screens.home.firstRun);
    expect(screen.queryByTestId('home-blocked-delete')).toBeNull();
  });

  it('rechecks the current profile before clearing settings or deleting', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    const id = await openHome(true);
    setSetting(`round_weak_${id}`, 'true');
    await fireEvent.press(screen.getByTestId('home-blocked-delete'));
    profiles().add('Other', '#222222');
    alert.mock.calls[0]![2]![1]!.onPress!();
    expect(source.store.load(id)).toBeDefined();
    expect(getSetting(`round_weak_${id}`)).toBe('true');
  });

  it('reports a failed deletion and keeps the recovery action available', async () => {
    const alert = jest.spyOn(Alert, 'alert');
    await openHome(true);
    jest.spyOn(source.store, 'delete').mockImplementation(() => {
      throw new Error('write failed');
    });
    await fireEvent.press(screen.getByTestId('home-blocked-delete'));
    alert.mock.calls[0]![2]![1]!.onPress!();
    expect(alert).toHaveBeenLastCalledWith(resources.en.marking.error);
    expect(screen.getByTestId('home-blocked-delete')).toBeVisible();
  });
});

import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { openDatabaseSync } from 'expo-sqlite';
import Home from '@/app/index';
import RangePicker from '@/app/range-picker';
import Handover from '@/app/round/handover';
import { profiles } from '@/db/profiles';
import { profile } from '@/db/schema';
import { getUserDb } from '@/db/user';
import { initI18n, resources } from '@/i18n';
import * as provider from '@/passages/PassageProvider';
import { resolveSelection, type HandoverParams } from '@/passages/selection';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { version } from '../../scripts/data/synthetic.json';

const mockPush = jest.fn(),
  mockRedirect = jest.fn(),
  mockBack = jest.fn(),
  mockHome = jest.fn();
let mockParams: Partial<HandoverParams>;
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  Link: ({ children }: { children: React.ReactNode }) => children,
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ push: mockPush, dismissTo: mockHome, back: mockBack, canGoBack: () => true }),
}));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

const client = openDatabaseSync(':memory:');
let source: provider.Passages;
beforeAll(() => {
  client.execSync(`CREATE TABLE meta(key,value);
  INSERT INTO meta VALUES('data_version','${version}');
  CREATE TABLE ayah(gid INTEGER PRIMARY KEY,surah,number,page,juz,hizb,quarter,first_word,last_word);
  WITH RECURSIVE seq(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM seq WHERE i<6235)
  INSERT INTO ayah SELECT i+1,i/55+1,i%55+1,i/10+1,i/200+1,i/100+1,i/25+1,i*10+1,i*10+10 FROM seq;`);
  source = {
    ...provider.connectPassages(client),
    counts: { surahs: 114, ayahs: 6236, words: 62360, groups: 0, pairs: 0 },
  };
});
afterAll(() => client.closeSync());
beforeEach(() => {
  jest.clearAllMocks();
  getUserDb().delete(profile).run();
  profiles().add('Noor', '#111111');
  setSetting('language', 'en');
  initI18n();
  jest.spyOn(provider, 'usePassages').mockReturnValue(source);
});
afterEach(() => {
  jest.restoreAllMocks();
});
const press = (id: string) => fireEvent.press(screen.getByTestId(id));

it('requires the pinned version and keeps the asset read only', () => {
  expect(() => client.execSync('DELETE FROM ayah')).toThrow(/readonly/);
  const stale = openDatabaseSync(':memory:');
  stale.execSync("CREATE TABLE meta(key,value); INSERT INTO meta VALUES('data_version','unexpected')");
  expect(() => provider.connectPassages(stale)).toThrow(/version/);
  stale.closeSync();
});

it('explains load failures and redirects only when data is absent', async () => {
  jest.mocked(provider.usePassages).mockReturnValue('error');
  await render(
    <ThemeProvider>
      <Home />
    </ThemeProvider>,
  );
  expect(screen.queryByTestId('home-new-round')).toBeNull();
  await screen.rerender(
    <ThemeProvider>
      <RangePicker />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('notice-text')).toHaveTextContent(resources.en.screens.notice.error);
  expect(mockRedirect).not.toHaveBeenCalled();
  jest.mocked(provider.usePassages).mockReturnValue(null);
  await screen.rerender(
    <ThemeProvider>
      <Handover />
    </ThemeProvider>,
  );
  expect(mockRedirect).toHaveBeenCalledWith('/');
});

it.each(['ar', 'en'] as const)(
  'previews valid free endpoints without starting a round in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const id = profiles().read().current!.id;
    await render(
      <ThemeProvider>
        <Home />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('home-new-round')).toBeEnabled();
    await screen.rerender(
      <ThemeProvider>
        <RangePicker />
      </ThemeProvider>,
    );
    await press('range-start-surah');
    await press('choice-2');
    expect(screen.getByTestId('range-next')).toBeDisabled();
    expect(screen.queryByTestId('range-estimate')).toBeNull();
    await press('range-start-surah');
    await press('choice-1');
    await press('range-start-ayah');
    await press('choice-3');
    await press('range-end-surah');
    await press('choice-2');
    await press('range-end-ayah');
    await press('choice-9');
    expect(screen.getByTestId('range-estimate')).toHaveTextContent(
      lang === 'ar' ? 'عدد الكلمات: ٦٢٠ · نحو ٧ د ٤٥ ث' : 'Words: 620 · About 7 min 45 sec',
    );
    await press('range-next');
    mockParams = { profileId: id, version, startAyah: '3', endAyah: '64' };
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/round/handover', params: mockParams });
    await screen.rerender(
      <ThemeProvider>
        <Handover />
      </ThemeProvider>,
    );
    expect(screen.getByText(resources[lang].screens.handover.body)).toBeOnTheScreen();
    await press('handover-edit');
    expect(mockBack).toHaveBeenCalled();
    await press('handover-home');
    expect(mockHome).toHaveBeenCalledWith('/');
    expect(source.read.recent(id)).toEqual([]);
    expect(source.store.active(id)).toBeFalsy();
    profiles().add('Other', '#222222');
    await screen.rerender(
      <ThemeProvider>
        <Handover key="stale" />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('notice-text')).toHaveTextContent(resources[lang].screens.notice.stale);
  },
  15000,
);

it('fills both endpoints from each division and only lists this profile’s recent passages', async () => {
  const first = profiles().read().current!;
  const hidden = source.store.start(first.id, 1, 1).state.round.passageId;
  const id = profiles().add('Other', '#222222').current!.id;
  const saved = source.store.start(id, 55, 56);
  saved.dispatch({ kind: 'finish' });
  await render(
    <ThemeProvider>
      <RangePicker />
    </ThemeProvider>,
  );
  expect(screen.queryByTestId(`recent-${hidden}`)).toBeNull();
  for (const key of ['page', 'quarter', 'surah', 'hizb', 'juz'] as const) {
    await press(`shortcut-${key}`);
    await press('choice-2');
    await press('range-next');
    const range = source.read.index.shortcut(key, 2);
    expect(mockPush).toHaveBeenLastCalledWith(
      expect.objectContaining({
        params: {
          profileId: id,
          version,
          startAyah: String(range.startAyah),
          endAyah: String(range.endAyah),
        },
      }),
    );
  }
  await press(`recent-${saved.state.round.passageId}`);
  await press('shortcut-page');
  await press('choice-cancel');
  expect(screen.getByTestId('range-estimate')).toHaveTextContent('Words: 20 · About 15 sec');
});

it('rejects invalid endpoints, stale versions and wrong profiles', () => {
  const params = { profileId: 'a', version, startAyah: '1', endAyah: '2' };
  for (const invalid of [
    { version: 'other' },
    { profileId: 'b' },
    { startAyah: '3' },
    { startAyah: '01' },
    { startAyah: '0' },
    { endAyah: '6237' },
    { endAyah: '2.0' },
    { endAyah: undefined },
  ]) {
    expect(resolveSelection(source, 'a', { ...params, ...invalid })).toBeUndefined();
  }
});

it('requests focus on the opening control after wheel cancellation or selection', async () => {
  const focus = jest.spyOn(AccessibilityInfo, 'sendAccessibilityEvent').mockImplementation(() => {});
  await render(
    <ThemeProvider>
      <RangePicker />
    </ThemeProvider>,
  );
  for (const action of ['choice-cancel', 'choice-2']) {
    const host = { id: action };
    await fireEvent.press(screen.getByTestId('range-start-ayah'), { currentTarget: host });
    const choice = screen.getByTestId('choice-1');
    expect(choice).toHaveTextContent(/^1$/);
    expect(choice).toBeSelected();
    expect(within(choice).getByTestId('icon-check')).toBeVisible();
    await press(action);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(focus).toHaveBeenCalledWith(expect.objectContaining(host), 'focus');
  }
});

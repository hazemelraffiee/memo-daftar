import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { openDatabaseSync } from 'expo-sqlite';
import Home from '@/app/index';
import RangePicker from '@/app/range-picker';

import { profiles } from '@/db/profiles';
import { profile } from '@/db/schema';
import { getUserDb } from '@/db/user';
import { initI18n, resources } from '@/i18n';
import * as provider from '@/passages/PassageProvider';
import { resolveSelection, type RangeParams } from '@/passages/selection';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { version } from '../../scripts/data/synthetic.json';

const mockPush = jest.fn(),
  mockRedirect = jest.fn(),
  mockReplace = jest.fn(),
  mockHome = jest.fn();
let mockParams: Partial<RangeParams>;
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  Link: ({ children }: { children: React.ReactNode }) => children,
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ push: mockPush, dismissTo: mockHome, replace: mockReplace, canGoBack: () => true }),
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
  mockParams = {};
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
      <RangePicker />
    </ThemeProvider>,
  );
  expect(mockRedirect).toHaveBeenCalledWith('/');
});

it.each(['ar', 'en'] as const)(
  'previews free endpoints and waits for Start in %s',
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
    await press('range-advanced');
    await press('range-start-surah');
    expect(screen.getAllByText(resources[lang].screens.rangePicker.test)).toHaveLength(1);
    await press('choice-2');
    expect(screen.getByTestId('range-next')).toBeDisabled();
    expect(screen.queryByTestId('range-estimate')).toBeNull();
    await press('range-start-surah');
    await press('choice-1');
    await press('range-start-ayah');
    await press('choice-3');
    await press('range-end-surah');
    expect(screen.getAllByText(resources[lang].screens.rangePicker.test)).toHaveLength(1);
    await press('choice-2');
    await press('range-end-ayah');
    await press('choice-9');
    expect(screen.getByTestId('range-estimate')).toHaveTextContent(
      lang === 'ar' ? 'عدد الكلمات: ٦٢٠ · نحو ٧ د ٤٥ ث' : 'Words: 620 · About 7 min 45 sec',
    );
    expect(source.read.recent(id)).toEqual([]);
    expect(source.store.active(id)).toBeFalsy();
    const create = jest.spyOn(source.store, 'start');
    await press('range-next');
    expect(create).toHaveBeenCalledWith(id, 3, 64);
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/round/listen',
      params: { roundId: source.store.active(id)!.state.round.id, fresh: '1' },
    });
    mockParams = { profileId: id, version, startAyah: '3', endAyah: '64' };
    profiles().add('Other', '#222222');
    await screen.rerender(
      <ThemeProvider>
        <RangePicker key="stale" />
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
    expect(screen.getByTestId(`shortcut-${key}`)).toBeSelected();
    await press(`unit-${key}-2`);
    const range = source.read.index.shortcut(key, 2);
    const address = (gid: number) => {
      const a = source.read.index.ayah(gid);
      return a.surah + ':' + a.number;
    };
    expect(screen.getByText(`From ${address(range.startAyah)} to ${address(range.endAyah)}`)).toBeVisible();
  }
  await press(`recent-${saved.state.round.passageId}`);
  await press('range-advanced');
  await press('range-end-ayah');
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

const picker = (
  <ThemeProvider>
    <RangePicker />
  </ThemeProvider>
);
it('filters by Arabic and Latin digits, adjusts the whole surah and clamps both ends', async () => {
  await render(picker);
  await fireEvent.changeText(screen.getByTestId('unit-search'), '٢');
  expect(screen.queryByTestId('unit-surah-1')).toBeNull();
  await press('unit-surah-2');
  expect(screen.getByText('From 2:1 to 2:55')).toBeVisible();
  expect(screen.getByTestId('range-start-ayah-dec')).toBeDisabled();
  expect(screen.getByTestId('range-end-ayah-inc')).toBeDisabled();
  await press('range-start-ayah-inc');
  await press('range-end-ayah-dec');
  expect(screen.getByText('From 2:2 to 2:54')).toBeVisible();
  await press('range-whole');
  expect(screen.getByText('From 2:1 to 2:55')).toBeVisible();
  await press('shortcut-page');
  await fireEvent.changeText(screen.getByTestId('unit-search'), '600');
  await press('unit-page-600');
  expect(screen.getByTestId('unit-page-600')).toBeSelected();
});
it('prefills Home endpoints and offers only Continue for an open round', async () => {
  mockParams = { startAyah: '55', endAyah: '56' };
  const id = profiles().read().current!.id;
  const roundId = source.store.start(id, 1, 1).state.round.id;
  await render(picker);
  expect(screen.getByText('From 1:55 to 2:1')).toBeVisible();
  expect(screen.queryByTestId('range-next')).toBeNull();
  await press('picker-continue');
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/round/listen', params: { roundId } });
});
it.each(['version', 'stale'] as const)('shows a %s notice for an invalid picker link', async (reason) => {
  mockParams = {
    startAyah: '1',
    endAyah: '2',
    ...(reason === 'version' ? { version: 'old' } : { profileId: 'wrong' }),
  };
  await render(picker);
  expect(screen.getByTestId('notice-text')).toHaveTextContent(resources.en.screens.notice[reason]);
});

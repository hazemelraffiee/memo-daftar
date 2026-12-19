import { fireEvent, render, screen } from '@testing-library/react-native';
import PassageScreen from '@/app/passage/[passageId]';
import WeakSpotsScreen from '@/app/weak-spots';
import { profiles } from '@/db/profiles';
import { initI18n, resources } from '@/i18n';
import * as provider from '@/passages/PassageProvider';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { recoverySource } from '../../test/recovery';

const mockPush = jest.fn();
const mockTitle = jest.fn();
let mockParams: Record<string, string>;
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: { title: string } }) => {
      mockTitle(options.title);
      return null;
    },
  },
  Redirect: () => null,
  useFocusEffect: jest.fn(),
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

let source: provider.Passages;
let profileId: string;
beforeEach(() => {
  jest.clearAllMocks();
  source = recoverySource();
  jest.spyOn(provider, 'usePassages').mockReturnValue(source);
  setSetting('language', 'en');
  setSetting('tips_enabled', '1');
  initI18n();
  profileId = profiles().add('Noor', '#111111').current!.id;
  mockParams = { profileId, version: source.version };
});
afterEach(() => {
  jest.restoreAllMocks();
  source.client.closeSync();
});

function finish() {
  const handle = source.store.start(profileId, 53, 54);
  handle.dispatch({ kind: 'finish' });
  return handle.state.round.passageId;
}

const map = () => (
  <ThemeProvider>
    <WeakSpotsScreen />
  </ThemeProvider>
);
const history = () => (
  <ThemeProvider>
    <PassageScreen />
  </ThemeProvider>
);

it('uses the selected path as the header and only offers practice on the leaf', async () => {
  finish();
  await render(map());
  expect(mockTitle).toHaveBeenLastCalledWith('Weak spots');
  for (const [path, title] of [
    ['1', 'Juz’ 1'],
    ['1.1', 'Juz’ 1 · Surah 1'],
    ['1.1.6', 'Juz’ 1 · Surah 1 · Page 6'],
  ] as const) {
    expect(screen.queryByTestId('weak-practise')).toBeNull();
    mockParams.path = path;
    await screen.rerender(map());
    expect(mockTitle).toHaveBeenLastCalledWith(title);
  }
  expect(screen.getByTestId('weak-practise')).toBeEnabled();
});

it.each([
  ['1', [53], '/range-picker'],
  ['1', [], '/range-picker'],
  ['0', [53], '/range-picker'],
] as const)('uses tips setting %s and matches %j to open %s', async (enabled, matches, pathname) => {
  finish();
  mockParams.path = '1.1.6';
  setSetting('tips_enabled', enabled);
  const tips = jest.spyOn(source.similar, 'tips').mockReturnValue([...matches]);
  const range = jest.spyOn(source.read.index, 'range');
  await render(map());
  // Page 6 spans 51–60. Surah 1 ends at 55, and only 53–54 were covered.
  expect(range).toHaveBeenCalledWith(51, 55);
  await fireEvent.press(screen.getByTestId('weak-practise'));
  expect(tips).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith({
    pathname,
    params: { profileId, version: source.version, startAyah: '51', endAyah: '55' },
  });
});

it('leaves practice available for the picker to resolve an active round', async () => {
  finish();
  source.store.start(profileId, 1, 2);
  mockParams.path = '1.1.6';
  await render(map());
  await fireEvent.press(screen.getByTestId('weak-practise'));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/range-picker',
    params: { profileId, version: source.version, startAyah: '51', endAyah: '55' },
  });
});

it('keeps the heatmap when range resolution fails and skips empty tiles', async () => {
  finish();
  mockParams.path = '1.1.6';
  const leaf = source.read.weakMap(profileId, [1, 1, 6])!;
  const weakMap = jest.spyOn(source.read, 'weakMap').mockReturnValue(leaf);
  const range = jest.spyOn(source.read.index, 'range').mockImplementation(() => {
    throw new Error('Missing ayah');
  });
  await render(map());
  expect(screen.queryByTestId('weak-practise')).toBeNull();
  expect(screen.getByTestId('heat-word-53')).toBeVisible();
  range.mockClear();
  weakMap.mockReturnValue({ ...leaf, tiles: [] });
  await screen.rerender(map());
  expect(range).not.toHaveBeenCalled();
  expect(screen.queryByTestId('weak-practise')).toBeNull();
});

it('opens the picker from both empty states only with passage data', async () => {
  mockParams.passageId = source.store.start(profileId, 1, 2).state.round.passageId;
  await render(map());
  await fireEvent.press(screen.getByTestId('weak-empty-start'));
  expect(mockPush).toHaveBeenCalledWith('/range-picker');
  mockPush.mockClear();
  await screen.rerender(history());
  await fireEvent.press(screen.getByTestId('history-empty-start'));
  expect(mockPush).toHaveBeenCalledWith('/range-picker');
  jest.mocked(provider.usePassages).mockReturnValue(null);
  await screen.rerender(history());
  expect(screen.queryByTestId('history-empty-start')).toBeNull();
  await screen.rerender(map());
  expect(screen.queryByTestId('weak-empty-start')).toBeNull();
});

it.each(['en', 'ar'] as const)('keeps the %s chevron decorative', async (language) => {
  setSetting('language', language);
  initI18n();
  mockParams.passageId = finish();
  await render(history());
  const glyph = resources[language].common.chevron;
  expect(screen.getByText(glyph)).toHaveProp('importantForAccessibility', 'no');
  expect(screen.getByTestId('saved-0').props.accessibilityLabel).not.toContain(glyph);
});

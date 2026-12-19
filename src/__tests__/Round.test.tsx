import { act, fireEvent, render, screen, within } from '@testing-library/react-native';
import { impactAsync } from 'expo-haptics';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { openDatabaseSync } from 'expo-sqlite';
import { Alert, AppState, BackHandler, StyleSheet, type AppStateStatus } from 'react-native';
import Settings from '@/app/settings';
import RangePicker from '@/app/range-picker';
import { fonts, markTint, palettes } from '@/theme/tokens';
import History from '@/app/passage/[passageId]';
import Home from '@/app/index';
import WeakSpots from '@/app/weak-spots';
import Listen from '@/app/round/listen';
import Review from '@/app/round/review';
import { profiles } from '@/db/profiles';
import { profile, setting } from '@/db/schema';
import { getUserDb } from '@/db/user';
import { MISTAKE_TYPE_IDS, MISTAKE_TYPES } from '@/domain/mistakeTypes';
import { initI18n, resources } from '@/i18n';
import * as provider from '@/passages/PassageProvider';
import { slices } from '@/rounds/slices';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { version } from '../../scripts/data/synthetic.json';

const mockPush = jest.fn(),
  mockBack = jest.fn(),
  mockReplace = jest.fn(),
  mockRedirect = jest.fn(),
  mockHome = jest.fn();
let mockParams: Record<string, string>;
jest.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options?: { headerRight?: () => React.ReactNode } }) =>
      options?.headerRight?.() ?? null,
  },
  Link: ({ children }: { children: React.ReactNode }) => children,
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useFocusEffect: (fn: () => void) => jest.requireActual('react').useEffect(fn, [fn]),
  useLocalSearchParams: () => mockParams,
  useNavigation: () => ({ getState: jest.fn() }),
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    dismissTo: mockHome,
    back: mockBack,
    canGoBack: () => true,
  }),
}));
jest.mock('@shopify/flash-list', () => ({ FlashList: jest.requireActual('react-native').FlatList }));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: 'light' },
}));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(async () => {}),
  deactivateKeepAwake: jest.fn(async () => {}),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: jest.requireActual('react-native').View,
  useSafeAreaInsets: () => ({ bottom: 0 }),
}));

const client = openDatabaseSync(':memory:');
let source: provider.Passages;
let profileId: string;
beforeAll(() => {
  client.execSync(`CREATE TABLE meta(key,value);
 INSERT INTO meta VALUES('data_version','${version}');
 CREATE TABLE ayah(gid INTEGER PRIMARY KEY,surah,number,page,juz,hizb,quarter,first_word,last_word,aya_text);
 CREATE TABLE word(gid INTEGER PRIMARY KEY,ayah,start_byte,end_byte);
 WITH RECURSIVE seq(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM seq WHERE i<6235)
 INSERT INTO ayah SELECT i+1,i/55+1,i%55+1,i/10+1,i/200+1,i/100+1,i/25+1,i*2+1,i*2+2,' α β  ! #' FROM seq;
 INSERT INTO word SELECT first_word,gid,1,6 FROM ayah;
 INSERT INTO word SELECT last_word,gid,8,9 FROM ayah;
 UPDATE ayah SET aya_text=' α β  ? #' WHERE gid IN (10,12);
 CREATE TABLE mutashabih_group(id,note);
 CREATE TABLE mutashabih_group_ayah(group_id,ayah);
 CREATE TABLE similar_pair(a,b,score);
 INSERT INTO mutashabih_group VALUES (1,'Synthetic 1'),(2,'Synthetic 2'),(3,'Synthetic 3'),(4,'');
 INSERT INTO mutashabih_group_ayah VALUES (1,10),(1,11),(1,12),(2,9),(3,10),(3,11),(4,7);
 INSERT INTO similar_pair VALUES (8,10,1),(10,11,0.5),(10,13,1),(10,14,0.8),(10,15,0.7),(10,16,0.95),(10,7000,1);
 DELETE FROM word WHERE ayah=16;`);
  source = {
    ...provider.connectPassages(client),
    counts: { surahs: 114, ayahs: 6236, words: 12472, groups: 0, pairs: 0 },
  };
});
afterAll(() => client.closeSync());
beforeEach(() => {
  jest.clearAllMocks();
  getUserDb().delete(profile).run();
  getUserDb().delete(setting).run();
  profileId = profiles().add('Noor', '#111111').current!.id;
  setSetting('language', 'en');
  initI18n();
  jest.spyOn(provider, 'usePassages').mockReturnValue(source);
  mockParams = { profileId, version, startAyah: '2', endAyah: '2' };
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const closeMenu = () => fireEvent(screen.getByTestId('listen-menu-modal'), 'requestClose');
const view = (node: React.ReactNode) => <ThemeProvider>{node}</ThemeProvider>;
it('keeps internal spaces, UTF-8 bytes, prefix, gaps and suffix', () => {
  expect(slices(client, source.read.index.ayah(1))).toEqual([
    { gid: 1, gap: ' ', body: 'α β', suffix: '' },
    { gid: 2, gap: '  ', body: '!', suffix: ' #' },
  ]);
});
it.each(['light', 'dark'] as const)(
  'uses the audited %s inks for controls and overlapping badges',
  async (scheme) => {
    setSetting('theme', scheme);
    const colors = palettes[scheme];
    await render(view(<RangePicker />));
    await press('range-next');
    mockParams = { roundId: source.store.active(profileId)!.state.round.id, fresh: '1' };
    await screen.rerender(view(<Listen />));
    expect(screen.getByTestId('listen-handover-card')).toBeVisible();
    expect(screen.getByTestId('handover-body')).toHaveStyle({
      color: colors.text,
      fontFamily: fonts.uiMedium,
    });
    await press('listen-handover-dismiss');
    expect(screen.queryByTestId('listen-handover-card')).toBeNull();
    expect(screen.getByTestId('mark-undo')).toBeDisabled();
    expect(screen.getByTestId('mark-undo')).toHaveStyle({ width: 48, height: 48, opacity: 0.38 });
    await press('word-3');
    if (scheme === 'dark') {
      const tile = StyleSheet.flatten(screen.getByTestId('type-forgot').props.style);
      expect({
        status: StyleSheet.flatten(screen.getByTestId('mark-status').props.style).color,
        surface: tile.backgroundColor,
        border: tile.borderColor,
      }).toMatchInlineSnapshot(`
       {
         "border": "#A8A091",
         "status": "#EDE7DA",
         "surface": "#1E1B18",
       }
      `);
    }
    for (const id of MISTAKE_TYPE_IDS) {
      expect(screen.getByTestId(`icon-type-${id}`).children[0]).toHaveProp('stroke', colors.markInk[id]);
    }
    await press('mark-clear');
    expect(screen.queryByTestId('mark-panel')).toBeNull();
    for (const id of ['forgot', 'tajweed'] as const) {
      await press('word-3');
      await press('type-' + id);
    }
    const fill = markTint(MISTAKE_TYPES.tajweed.color);
    expect(screen.getByTestId('word-3')).toHaveStyle({ backgroundColor: fill, color: colors.text });
    for (const id of ['forgot', 'tajweed'] as const) {
      const glyphs = screen.getAllByText(MISTAKE_TYPES[id].glyph);
      expect(glyphs).toHaveLength(1);
      for (const glyph of glyphs) expect(glyph).toHaveStyle({ color: colors.markInk[id] });
    }
    await press('word-3');
    expect(screen.getByTestId('word-3')).toHaveStyle({
      backgroundColor: colors.selection,
      color: colors.primary,
    });
    expect(within(screen.getByTestId('type-tajweed')).getByTestId('icon-check')).toBeVisible();
    expect(screen.getByTestId('type-tajweed')).toHaveStyle({
      backgroundColor: fill,
      borderColor: colors.markInk.tajweed,
    });
  },
  30000,
);

it('starts once, reveals, persists a span, recovers edits and compares finished attempts', async () => {
  await render(view(<RangePicker />));
  await press('range-next');
  await press('range-next');
  const saved = source.store.active(profileId)!;
  const roundId = saved.state.round.id;
  mockParams = { roundId };
  expect(mockReplace).toHaveBeenCalledTimes(1);
  expect(mockReplace).toHaveBeenCalledWith({
    pathname: '/round/listen',
    params: { ...mockParams, fresh: '1' },
  });
  await screen.rerender(view(<Listen />));
  expect(screen.queryByTestId('listen-handover-card')).toBeNull();
  expect(screen.queryByTestId('type-forgot')).toBeNull();
  await press('reveal-previous');
  await press('reveal-next');
  expect(source.store.load(roundId)!.state.round).toMatchObject({ revealedStartAyah: 1, revealedEndAyah: 3 });
  await press('listen-more');
  await press('weak-toggle');
  await closeMenu();
  await press('word-5');
  await press('word-2');
  await press('type-forgot');
  expect(impactAsync).toHaveBeenCalledWith('light');
  await press('word-3');
  const read = () => source.store.load(roundId)!.state;
  expect(read().marks[0]).toMatchObject({ startWord: 2, endWord: 5, textSnapshot: ['!', 'α β  !', 'α β'] });
  await screen.rerender(view(<Home />));
  expect(screen.getByTestId('home-continue')).toBeOnTheScreen();
  expect(screen.getByTestId('home-new-round')).toBeEnabled();
  await screen.rerender(view(<Listen />));
  await press('listen-more');
  expect(screen.getByTestId('weak-toggle')).not.toBeChecked();
  await closeMenu();
  await press('remove-forgot-2-5');
  expect(read().marks).toHaveLength(0);
  await press('mark-undo');
  await press('mark-redo');
  await press('mark-undo');
  await press('word-3');
  await press('type-tajweed');
  expect(read().marks).toHaveLength(2);
  await press('round-finish');
  expect(mockReplace).toHaveBeenLastCalledWith({ pathname: '/round/review', params: mockParams });
  const duration = read().round.activeMs;
  await screen.rerender(view(<Review />));
  expect(screen.getByTestId('review-total')).toHaveTextContent(/^2$/);
  await press('individual-toggle');
  expect(screen.getByTestId('individual-toggle')).toBeChecked();
  await press('individual-toggle');
  expect(screen.getByText('mistakes')).toBeVisible();
  expect(screen.getByTestId('review-comparison')).toHaveTextContent(resources.en.marking.first);
  expect(screen.queryByTestId('count-skipped')).toBeNull();
  expect(within(screen.getByTestId('count-tajweed')).getByTestId('icon-type-tajweed')).toBeVisible();
  expect(screen.getByTestId('count-tajweed')).toHaveAccessibleName('Tajweed · 1');
  await press('review-edit');
  await press('word-3');
  await press('remove-tajweed-3-3');
  await press('round-finish');
  expect(read().round.activeMs).toBe(duration);
  expect(screen.getByTestId('review-total')).toHaveTextContent(/^1$/);
  expect(screen.getByText('mistake')).toBeVisible();
  expect(screen.queryByTestId('count-tajweed')).toBeNull();
  expect(screen.queryByTestId('review-resume')).toBeNull();
  expect(screen.queryByTestId('review-delete')).toBeNull();
  await press('review-more');
  expect(screen.getByTestId('review-delete')).toBeVisible();
  await press('review-resume');
  expect(read().round.status).toBe('active');
  await screen.rerender(view(<Listen />));
  await press('round-finish');
  await screen.rerender(view(<Home />));
  expect(screen.getByTestId('home-passage-0')).toBeEnabled();
  const next = source.store.start(profileId, 2, 2);
  next.dispatch({ kind: 'finish' });
  mockParams = { roundId: next.state.round.id };
  await screen.rerender(view(<Review />));
  expect(screen.getByTestId('review-comparison')).toHaveTextContent('1 fewer than last time');
  expect(screen.getByTestId('icon-down')).toBeVisible();
  expect(screen.getByText('No mistakes. Well done.')).toBeVisible();
  expect(screen.queryAllByTestId(/^count-/)).toHaveLength(0);
  const alert = jest.spyOn(Alert, 'alert');
  await press('review-more');
  await press('review-delete');
  expect(alert.mock.calls[0]![1]).toBe(resources.en.marking.confirm);
  expect(source.store.load(mockParams.roundId!)).toBeDefined();
  alert.mock.calls[0]![2]![1]!.onPress!();
  expect(source.store.load(mockParams.roundId!)).toBeUndefined();
  expect(mockHome).toHaveBeenCalledWith('/');
}, 30000);
it('checkpoints on foreground, background and blur and only holds awake while listening', async () => {
  jest.useFakeTimers();
  let change!: (s: AppStateStatus) => void;
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, fn) => {
    change = fn;
    return { remove: jest.fn() };
  });
  const id = source.store.start(profileId, 1, 1).state.round.id;
  mockParams = { roundId: id };
  const elapsed = () => source.store.load(id)!.state.round.activeMs;
  await render(view(<Listen />));
  change('active');
  expect(activateKeepAwakeAsync).toHaveBeenCalledWith(id);
  await act(async () => {
    jest.advanceTimersByTime(6200);
  });
  expect(elapsed()).toBe(5000);
  change('background');
  expect(deactivateKeepAwake).toHaveBeenCalledWith(id);
  expect(elapsed()).toBe(6200);
  await act(async () => {
    jest.advanceTimersByTime(30000);
  });
  change('active');
  await act(async () => {
    jest.advanceTimersByTime(700);
  });
  await screen.unmount();
  expect(elapsed()).toBe(6900);
});
it('guards profile, status and version and never steals another active slot', async () => {
  const handle = source.store.start(profileId, 2, 2);
  const roundId = handle.state.round.id;
  await render(view(<RangePicker />));
  await press('picker-continue');
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/round/listen', params: { roundId } });
  mockParams = { roundId };
  await screen.rerender(view(<Review />));
  expect(mockRedirect).toHaveBeenCalledWith('/');
  handle.dispatch({ kind: 'finish' });
  source.store.start(profileId, 3, 3);
  await screen.rerender(view(<Review key="valid" />));
  await press('review-more');
  expect(screen.getByText(resources.en.marking.conflict)).toBeVisible();
  expect(screen.getByTestId('review-delete')).toBeEnabled();
  expect(screen.queryByTestId('review-resume')).toBeNull();
  jest.mocked(provider.usePassages).mockReturnValue({ ...source, version: 'other' });
  await screen.rerender(view(<Review key="version" />));
  expect(screen.queryByTestId('review-edit')).toBeNull();
  jest.mocked(provider.usePassages).mockReturnValue(source);
  profiles().add('Other', '#222222');
  await screen.rerender(view(<Review key="owner" />));
  expect(screen.queryByTestId('review-edit')).toBeNull();
});

it('keeps hidden marks removable and honors weak defaults and Arabic labels', async () => {
  setSetting('language', 'ar');
  setSetting('hidden_types', '["forgot"]');
  setSetting('show_weak_spots_default', 'false');
  setSetting('theme', 'dark');
  initI18n();
  const previous = source.store.start(profileId, 1, 1);
  previous.dispatch({ kind: 'tap', word: 1 });
  previous.dispatch({ kind: 'toggle', type: 'forgot' });
  previous.dispatch({ kind: 'finish' });
  const handle = source.store.start(profileId, 1, 1);
  mockParams = { roundId: handle.state.round.id };
  await render(view(<Listen />));
  await press('listen-more');
  expect(screen.getByTestId('weak-toggle')).not.toBeChecked();
  await press('weak-toggle');
  await closeMenu();
  expect(screen.getByTestId('word-1')).toHaveStyle({ backgroundColor: '#F2B7054D' });
  expect(screen.getByText(/الكلمة ١.*موضع ضعف سابق/)).toBeVisible();
  expect(screen.queryByTestId('type-forgot')).toBeNull();
  await press('word-1');
  await press('type-skipped');
  expect(screen.getByTestId('listen-count')).toHaveTextContent('١ خطأ');
  await press('word-1');
  await press('type-skipped');
  expect(screen.getByTestId('mark-undo')).toBeEnabled();
  expect(source.store.load(mockParams.roundId!)!.state.marks).toHaveLength(0);
  await screen.rerender(view(<Home />));
  mockParams = { roundId: previous.state.round.id };
  await screen.rerender(view(<Review />));
  expect(screen.getByTestId('count-forgot')).toHaveAccessibleName('نسيان · ١');
  expect(screen.getByTestId('word-1')).toHaveTextContent('α β●');
  await press('review-edit');
  await press('word-1');
  await screen.rerender(view(<Home />));
  await screen.rerender(view(<Review />));
  await press('remove-forgot-1-1');
  await press('round-finish');
  expect(screen.queryByTestId('count-forgot')).toBeNull();
  expect(screen.getByTestId('review-total')).toHaveTextContent(/^٠$/);
  expect(screen.getByText('لا أخطاء. أحسنت.')).toBeVisible();
});

it.each(['ar', 'en'] as const)(
  'guides a first round and explains Continue in the picker in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const { screens, marking } = resources[lang];
    await render(view(<Home />));
    expect(screen.getByTestId('home-first-run')).toHaveTextContent(screens.home.firstRun);
    const round = source.store.start(profileId, 1, 1);
    await screen.rerender(view(<RangePicker />));
    expect(screen.getByText(screens.rangePicker.conflict)).toBeVisible();
    expect(screen.queryByText(marking.conflict)).toBeNull();
    expect(screen.getByTestId('picker-continue')).toHaveAccessibleName(screens.rangePicker.continue);
    await press('picker-continue');
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/round/listen',
      params: { roundId: round.state.round.id },
    });
    await screen.rerender(view(<Home />));
    expect(screen.queryByTestId('home-first-run')).toBeNull();
    round.dispatch({ kind: 'finish' });
    await screen.rerender(view(<Home key="finished" />));
    expect(screen.getByTestId('home-new-round')).toBeEnabled();
    expect(screen.queryByTestId('home-first-run')).toBeNull();
  },
);

it('keeps marking available beside a long collapsible tips list', async () => {
  mockParams = { roundId: source.store.start(profileId, 9, 11).state.round.id };
  jest.spyOn(source.similar, 'tips').mockReturnValue(Array.from({ length: 100 }, (_, i) => i + 9));
  await render(view(<Listen />));
  const list = within(screen.getByTestId('tips-list'));
  expect(list.getByTestId('note-9-2')).toBeVisible();
  expect(list.queryByTestId('round-finish')).toBeNull();
  expect(screen.getByTestId('round-finish')).toBeVisible();
  await press('tips-toggle');
  expect(screen.queryByTestId('note-9-2')).toBeNull();
  await press('tips-toggle');
  expect(screen.getByTestId('note-9-2')).toBeVisible();
  await press('tips-skip');
  expect(screen.queryByTestId('tips-list')).toBeNull();
});

it('rejects a stale picker press and unpublished changes after a failed commit', async () => {
  await render(view(<RangePicker />));
  profiles().add('Changed', '#333333');
  await press('range-next');
  expect(screen.getByTestId('notice-text')).toHaveTextContent(resources.en.screens.notice.stale);
  await press('notice-home');
  expect(mockHome).toHaveBeenCalledWith('/');
  expect(source.store.active(profileId)).toBeUndefined();
  expect(mockReplace).not.toHaveBeenCalled();
  profiles().select(profileId);
  const handle = source.store.start(profileId, 1, 1);
  mockParams = { roundId: handle.state.round.id };
  await screen.rerender(view(<Listen />));
  await press('word-1');
  const other = source.store.load(mockParams.roundId!)!;
  other.dispatch({ kind: 'clear' });
  const alert = jest.spyOn(Alert, 'alert');
  await press('type-forgot');
  expect(alert).toHaveBeenCalled();
  expect(impactAsync).not.toHaveBeenCalled();
  expect(source.store.load(mockParams.roundId!)!.state.marks).toHaveLength(0);
  expect(screen.getByTestId('mark-status')).toHaveTextContent('Words selected · 1');
  await screen.unmount();
});

it.each(['ar', 'en'] as const)(
  'exposes labeled marking controls and overlapping types in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const { marking } = resources[lang];
    const roundId = source.store.start(profileId, 1, 1).state.round.id;
    mockParams = { roundId };
    await render(view(<Listen />));
    await press('listen-more');
    expect(screen.getAllByRole('switch')).toHaveLength(2);
    const toggle = screen.getByRole('switch', { name: marking.weak });
    expect(toggle).toBeChecked();
    expect(toggle).toHaveStyle({ minHeight: 56 });
    await fireEvent.press(toggle);
    expect(toggle).not.toBeChecked();
    await closeMenu();
    await press('word-1');
    for (const type of MISTAKE_TYPE_IDS) {
      const button = screen.getByRole('button', { name: marking.mistakeTypes[type] });
      expect(button).toBeEnabled();
      expect(button).toHaveStyle({ minHeight: 56, minWidth: 48 });
    }
    expect(screen.getByTestId('word-1')).toBeSelected();
    await press('word-1');
    expect(screen.queryByTestId('type-forgot')).toBeNull();
    for (const type of ['forgot', 'tajweed']) {
      await press('word-1');
      await press(`type-${type}`);
    }
    await press('word-1');
    for (const type of ['forgot', 'tajweed']) {
      expect(screen.getByTestId(`type-${type}`)).toBeSelected();
      expect(screen.getByTestId(`remove-${type}-1-1`)).toBeEnabled();
    }
    await press('type-forgot');
    expect(source.store.load(roundId)!.state.marks.map((mark) => mark.type)).toEqual(['tajweed']);
    expect(impactAsync).toHaveBeenCalledTimes(2);
  },
);

it('scopes passage links, hides unavailable data and separates active from finished attempts', async () => {
  const handle = source.store.start(profileId, 1, 1);
  const { passageId } = handle.state.round;
  mockParams = { passageId };
  await render(view(<History />));
  expect(screen.getByTestId('history-empty')).toBeOnTheScreen();
  expect(screen.queryByRole('image')).toBeNull();
  handle.dispatch({ kind: 'finish' });
  const other = profiles().add('Other', '#222222').current!.id;
  source.store.start(other, 1, 1).dispatch({ kind: 'finish' });
  await screen.rerender(view(<History key="other" />));
  expect(screen.getByTestId('notice-text')).toHaveTextContent(resources.en.screens.notice.missing);
  expect(screen.queryByTestId('saved-0')).toBeNull();
  expect(source.read.totals(other, passageId)).toEqual([]);
  profiles().select(profileId);
  jest.mocked(provider.usePassages).mockReturnValue(null);
  await screen.rerender(view(<Home />));
  expect(screen.queryByTestId('home-passage-0')).toBeNull();
  expect(screen.getByTestId('home-settings')).toBeEnabled();
  mockRedirect.mockClear();
  await screen.rerender(view(<History />));
  expect(mockRedirect).toHaveBeenCalledWith('/');
});

it.each(['ar', 'en'] as const)(
  'labels chronological chart values and newest-first reviews in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const first = source.store.start(profileId, 1, 1, 1);
    first.dispatch({ kind: 'tap', word: 1 }, 2);
    first.dispatch({ kind: 'toggle', type: 'forgot' }, 3);
    first.dispatch({ kind: 'finish' }, 4);
    const { passageId, id } = first.state.round;
    source.store.start(profileId, 1, 1, 5).dispatch({ kind: 'finish' }, 6);
    mockParams = { passageId };
    await render(view(<Home />));
    expect(screen.getByTestId('home-passage-0')).toHaveAccessibleName(lang === 'ar' ? /١ · ٠$/ : /1 · 0$/);
    expect(screen.queryByTestId('home-passage-1')).toBeNull();
    await press('home-passage-0');
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/passage/[passageId]', params: mockParams });
    await screen.rerender(view(<History />));
    expect(screen.getByRole('image')).toHaveAccessibleName(
      lang === 'ar'
        ? /التسميع ١ · الأخطاء · ١ · التسميع ٢ · الأخطاء · ٠/
        : /Round 1 · Mistakes · 1 · Round 2 · Mistakes · 0/,
    );
    expect(screen.getByTestId('saved-0')).toHaveAccessibleName(
      lang === 'ar' ? /التسميع ٢ .*٠$/ : /Round 2 .*0$/,
    );
    await press('saved-1');
    mockParams = { roundId: id, historyId: passageId };
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/round/review', params: mockParams });
    await screen.rerender(view(<Review />));
    await press('review-edit');
    await press('mark-undo');
    await press('round-exit');
    expect(mockBack).not.toHaveBeenCalled();
    await press('review-done');
    expect(mockBack).toHaveBeenCalledTimes(1);
    mockParams = { passageId };
    await screen.rerender(view(<History />));
    expect(screen.getByTestId('saved-1')).toHaveAccessibleName(
      lang === 'ar' ? /الأخطاء · ٠$/ : /Mistakes · 0$/,
    );
  },
);

it('pages older rounds and preserves the passage through resume, finish and delete', async () => {
  const first = source.store.start(profileId, 2, 2, 1);
  const { id, passageId } = first.state.round;
  first.dispatch({ kind: 'finish' }, 2);
  for (let i = 3; i <= 10; i++) source.store.start(profileId, 2, 2, i).dispatch({ kind: 'finish' }, i);
  mockParams = { passageId };
  await render(view(<History />));
  expect(screen.getByTestId('saved-0')).toHaveAccessibleName(/^Round 9 /);
  expect(screen.getByRole('image')).toHaveAccessibleName(/Round 2 .*Round 9 /);
  await fireEvent.press(screen.getByText('Show older rounds'));
  expect(screen.getByTestId('saved-0')).toHaveAccessibleName(/^Round 1 /);
  expect(screen.queryByTestId('saved-1')).toBeNull();
  mockParams = { roundId: id, historyId: passageId };
  await screen.rerender(view(<Review />));
  await press('review-more');
  expect(screen.getByTestId('review-delete')).toBeVisible();
  await press('review-resume');
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/round/listen', params: mockParams });
  await screen.rerender(view(<Listen />));
  await press('round-finish');
  expect(mockReplace).toHaveBeenCalledWith({ pathname: '/round/review', params: mockParams });
  await screen.rerender(view(<Review />));
  const alert = jest.spyOn(Alert, 'alert');
  await press('review-more');
  await press('review-delete');
  expect(alert.mock.calls[0]![1]).toBe(resources.en.marking.confirm);
  alert.mock.calls[0]![2]![1]!.onPress!();
  expect(mockBack).toHaveBeenCalled();
  expect(source.read.totals(profileId, passageId)).toHaveLength(8);
});

it('expands earlier passages, resets on profile switch and blocks incompatible reviews', async () => {
  const other = profiles().add('Other', '#222222').current!.id;
  profiles().select(profileId);
  for (let i = 1; i <= 4; i++) source.store.start(profileId, i, i, i).dispatch({ kind: 'finish' }, i);
  const oldest = source.read.recent(profileId)[3]!;
  await render(view(<Home />));
  expect(screen.queryByTestId('home-passage-3')).toBeNull();
  await fireEvent.press(screen.getByText('Earlier passages'));
  await press('home-passage-3');
  mockParams = { passageId: oldest.id };
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/passage/[passageId]', params: mockParams });
  await press('home-reciter');
  await press(`switch-${other}`);
  expect(screen.queryByTestId('home-passage-0')).toBeNull();
  await press('home-reciter');
  await press(`switch-${profileId}`);
  expect(screen.queryByTestId('home-passage-3')).toBeNull();
  jest.mocked(provider.usePassages).mockReturnValue({ ...source, version: 'other' });
  await screen.rerender(view(<History />));
  expect(screen.getByText(resources.en.marking.blocked)).toBeOnTheScreen();
  expect(screen.queryByTestId('saved-0')).toBeNull();
});

it.each(['ar', 'en'] as const)(
  'drills into overlapping revealed marks and clean words in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const ar = lang === 'ar';
    const first = source.store.start(profileId, 55, 55, 1);
    first.dispatch({ kind: 'next' }, 2);
    first.dispatch({ kind: 'tap', word: 110 }, 3);
    first.dispatch({ kind: 'tap', word: 111 }, 4);
    first.dispatch({ kind: 'toggle', type: 'forgot' }, 5);
    first.dispatch({ kind: 'tap', word: 111 }, 6);
    first.dispatch({ kind: 'toggle', type: 'vowel' }, 7);
    mockParams = { profileId, version };
    await render(view(<WeakSpots />));
    expect(screen.getByTestId('weak-empty')).toBeOnTheScreen();
    first.dispatch({ kind: 'finish' }, 8);
    for (let i = 9; i <= 11; i++) source.store.start(profileId, 55, 55, i).dispatch({ kind: 'finish' }, i);
    await screen.rerender(view(<WeakSpots />));
    expect(screen.getByTestId('weak-juz-1')).toHaveAccessibleName(
      ar ? /متوسط.*٢ من ٢٠٠/ : /Medium.*2 of 200/,
    );
    expect(screen.getByTestId('weak-juz-2')).toBeDisabled();
    for (const [id, path] of [
      ['juz-1', '1'],
      ['surah-2', '1.2'],
      ['page-6', '1.2.6'],
    ] as const) {
      await press('weak-' + id);
      mockParams = { profileId, version, path };
      expect(mockPush).toHaveBeenLastCalledWith({ pathname: '/weak-spots', params: mockParams });
      await screen.rerender(view(<WeakSpots />));
      if (path === '1') expect(screen.getByTestId('weak-surah-1')).toHaveAccessibleName(ar ? /خفيف/ : /Low/);
      if (path === '1.2')
        expect(screen.getByTestId('weak-page-6')).toHaveAccessibleName(ar ? /١ من ٥/ : /1 of 5/);
    }
    expect(screen.queryByTestId('heat-word-110')).toBeNull();
    expect(screen.getByTestId('heat-word-111')).toHaveAccessibleName(
      ar ? 'آية ١ · الكلمة ١ · متوسط' : 'Ayah 1 · Word 1 · Medium',
    );
    expect(screen.getByTestId('heat-word-112')).toHaveAccessibleName(ar ? /بلا أخطاء/ : /Clear/);
    expect(screen.queryByTestId('heat-word-113')).toBeNull();
    source.store.delete(first.state.round.id);
    mockParams = { profileId, version };
    await screen.rerender(view(<WeakSpots />));
    expect(screen.getByTestId('weak-clean')).toBeOnTheScreen();
  },
);

it('rejects invalid intersections, switched profiles, stale versions and unavailable maps', async () => {
  source.store.start(profileId, 1, 1).dispatch({ kind: 'finish' });
  const other = profiles().add('Other', '#222222').current!.id;
  mockParams = { profileId, version };
  await render(view(<WeakSpots />));
  expect(screen.getByTestId('notice-text')).toHaveTextContent(resources.en.screens.notice.profile);
  expect(screen.queryByTestId('weak-juz-1')).toBeNull();
  mockParams = { profileId: other, version };
  await screen.rerender(view(<WeakSpots />));
  expect(screen.getByTestId('weak-empty')).toBeOnTheScreen();
  const invalidRoutes: Record<string, string>[] = [{ path: '01' }, { path: '1.2.1' }, { version: 'stale' }];
  for (const invalid of invalidRoutes) {
    mockRedirect.mockClear();
    mockParams = { profileId: other, version, ...invalid };
    await screen.rerender(view(<WeakSpots />));
    expect(screen.getByTestId('notice-text')).toHaveTextContent(
      invalid.version ? resources.en.screens.notice.version : resources.en.screens.notice.stale,
    );
  }
  jest.mocked(provider.usePassages).mockReturnValue(null);
  mockParams = { profileId: other, version };
  await screen.rerender(view(<Home />));
  expect(screen.queryByTestId('home-weak')).toBeNull();
  mockRedirect.mockClear();
  await screen.rerender(view(<WeakSpots />));
  expect(mockRedirect).toHaveBeenCalledWith('/');
});

it('orders tips, keeps singletons and ranks unique valid destinations before truncating', () => {
  const { similar } = source;
  expect(similar.tips(7, 11)).toEqual([9, 10, 11]);
  expect(similar.notes(9)).toHaveLength(1);
  expect(similar.choices(9)).toEqual([]);
  expect(similar.choices(10).map((c) => [c.gid, c.curated])).toEqual([
    [12, true],
    [11, true],
    [8, false],
    [13, false],
    [14, false],
  ]);
  expect(similar.choices(8)).toEqual([{ gid: 10, curated: false, score: 1 }]);
  expect(similar.compare(10, 16)).toBeUndefined();
  expect(similar.compare(10, 7000)).toBeUndefined();
  expect(similar.origin(31)).toBeUndefined();
});

it.each(['ar', 'en'] as const)(
  'shows fictional notes and original UTF-8 comparison slices in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    mockParams = { roundId: source.store.start(profileId, 9, 10).state.round.id };
    await render(view(<Listen />));
    expect(screen.getByText(resources[lang].screens.tips.single)).toBeOnTheScreen();
    expect(screen.getAllByText(resources[lang].screens.tips.fiction)).toHaveLength(3);
    expect(screen.queryByText(/quranpedia/i)).toBeNull();
    expect(screen.getByTestId('note-9-2')).toHaveStyle({ fontFamily: fonts.ui });
    expect(screen.queryByTestId('compared-9')).toBeNull();
    expect(screen.getByTestId('comparison-10-12')).toBeOnTheScreen();
    expect(screen.getByTestId('compared-11')).toHaveStyle({ fontFamily: fonts.quran });
    expect(screen.getByTestId('compared-11')).toHaveTextContent(' α β  ! #', { normalizer: (text) => text });
    expect(screen.getByTestId('token-22')).toHaveStyle({ textDecorationLine: 'underline' });
    expect(screen.getByTestId('token-21')).not.toHaveStyle({ textDecorationLine: 'underline' });
    await press('tips-skip');
    expect(screen.queryByTestId('tips-list')).toBeNull();
    expect(source.store.active(profileId)?.state.round.id).toBe(mockParams.roundId);
    await screen.rerender(view(<Home />));
    await screen.rerender(view(<Listen />));
    expect(screen.queryByTestId('tips-list')).toBeNull();
  },
);

it('bypasses disabled tips, retains the preference and guards unavailable and stale routes', async () => {
  mockParams = { roundId: source.store.start(profileId, 9, 10).state.round.id };
  await render(view(<Listen />));
  expect(screen.getByTestId('tips-list')).toBeVisible();
  await screen.rerender(view(<Settings />));
  await press('tips-switch');
  await screen.rerender(view(<Listen />));
  expect(screen.queryByTestId('tips-list')).toBeNull();
  await screen.rerender(view(<Settings />));
  expect(screen.getByTestId('tips-switch')).not.toBeChecked();
  await press('tips-switch');
  mockParams = { profileId: 'stale', version, startAyah: '9', endAyah: '10' };
  await screen.rerender(view(<RangePicker />));
  expect(screen.getByTestId('notice-text')).toHaveTextContent(resources.en.screens.notice.stale);
  jest.mocked(provider.usePassages).mockReturnValue(null);
  await screen.rerender(view(<Settings />));
  expect(screen.queryByTestId('tips-switch')).toBeNull();
  for (const id of ['size-value', 'weak-switch', 'visible-forgot'])
    expect(screen.queryByTestId(id)).toBeNull();
  expect(screen.getByTestId('settings-profiles')).toBeOnTheScreen();
  mockRedirect.mockClear();
  await screen.rerender(view(<RangePicker />));
  expect(mockRedirect).toHaveBeenCalledWith('/');
});

it('preserves selection through notes, skips links and replays a linked reverse span across reopen', async () => {
  const roundId = source.store.start(profileId, 9, 11).state.round.id;
  mockParams = { roundId };
  const read = () => source.store.load(roundId)!.state;
  await render(view(<Listen />));
  await press('tips-skip');
  await press('word-21');
  await press('marker-9');
  expect(screen.queryByTestId('word-21')).toBeNull();
  expect(screen.getByTestId('type-forgot')).toBeEnabled();
  expect(screen.getAllByText(resources.en.screens.rangePicker.test)).toHaveLength(1);
  expect(screen.getByText(resources.en.screens.tips.single)).toBeOnTheScreen();
  await press('similar-close');
  await press('word-20');
  await press('type-mutashabih');
  expect(read().marks[0]).toMatchObject({ startWord: 20, endWord: 21, linkedAyah: null });
  await press('similar-close');
  await press('mark-undo');
  await press('word-21');
  await press('word-20');
  await press('type-mutashabih');
  expect(screen.getByTestId('link-8')).toHaveAccessibleName(/Computed/);
  await press('link-11');
  const mark = read().marks[0];
  expect(mark).toMatchObject({ linkedAyah: 11, textSnapshot: ['?', 'α β'] });
  await screen.rerender(view(<Home />));
  await screen.rerender(view(<Listen />));
  await press('mark-undo');
  expect(read().marks).toEqual([]);
  await press('mark-redo');
  expect(read().marks).toEqual([mark]);
  expect(screen.queryByTestId('link-11')).toBeNull();
  await press('round-finish');
  await screen.rerender(view(<Review />));
  expect(screen.getByTestId('comparison-10-11')).toBeOnTheScreen();
  expect(screen.queryByTestId('marker-10')).toBeNull();
  await press('review-edit');
  await press('word-20');
  await press('word-21');
  await press('type-mutashabih');
  expect(screen.queryByTestId('similar-close')).toBeNull();
  expect(read().marks).toEqual([]);
});

it.each(['ar', 'en'] as const)('links a computed-only match without a tip or marker in %s', async (lang) => {
  setSetting('language', lang);
  initI18n();
  const roundId = source.store.start(profileId, 8, 8).state.round.id;
  mockParams = { roundId };
  expect(source.similar.tips(8, 8)).toEqual([]);
  await render(view(<Listen />));
  expect(screen.queryByTestId('tips-list')).toBeNull();
  expect(screen.queryByTestId('marker-8')).toBeNull();
  await press('word-15');
  await press('type-mutashabih');
  expect(screen.getByTestId('link-10')).toHaveAccessibleName(
    lang === 'ar' ? /اقتراح آلي.*١:١٠/ : /Computed.*1:10/,
  );
  await press('link-10');
  await press('round-finish');
  expect(source.store.load(roundId)!.state.marks[0]).toMatchObject({ startWord: 15, linkedAyah: 10 });
  await screen.rerender(view(<Review />));
  expect(screen.getByTestId('comparison-8-10')).toBeOnTheScreen();
});

it.each([
  ['en', 'light', 'smaller', 1, '75%', 21, 17],
  ['ar', 'dark', 'larger', 4, '٢٠٠٪', 56, 44],
] as const)(
  'uses the saved %s size in tips, listening and review',
  async (language, theme, action, taps, label, size, comparison) => {
    setSetting('language', language);
    setSetting('theme', theme);
    initI18n();
    await render(view(<Settings />));
    for (let i = 0; i < taps; i++) await press(`size-${action}`);
    expect(screen.getByTestId(`size-${action}`)).toBeDisabled();
    await press('weak-switch');
    await press('visible-forgot');
    const handle = source.store.start(profileId, 10, 10);
    mockParams = { roundId: handle.state.round.id };
    await screen.rerender(view(<Listen />));
    expect(screen.getByTestId('compared-11')).toHaveStyle({
      fontSize: comparison,
      lineHeight: comparison * 2,
    });
    expect(screen.getByTestId('ayah-10')).toHaveStyle({ fontSize: size, lineHeight: size * 2 });
    await press('word-19');
    expect(screen.queryByTestId('type-forgot')).toBeNull();
    await press('mark-clear');
    await press('listen-more');
    expect(screen.getByTestId('weak-toggle')).not.toBeChecked();
    await press('weak-toggle');
    await closeMenu();
    await screen.rerender(view(<Settings />));
    expect(screen.getByTestId('size-value')).toHaveTextContent(label);
    expect(screen.getByTestId('weak-switch')).not.toBeChecked();
    expect(screen.getByTestId('weak-switch-switch', { includeHiddenElements: true })).toHaveProp(
      'value',
      false,
    );
    expect(screen.getByTestId('visible-forgot')).not.toBeChecked();
    await screen.rerender(view(<Listen />));
    await press('listen-more');
    expect(screen.getByTestId('weak-toggle')).toBeChecked();
    await closeMenu();
    await press('round-finish');
    await screen.rerender(view(<Review />));
    expect(screen.getByTestId('ayah-10')).toHaveStyle({ fontSize: size });
  },
);

it.each(['[', JSON.stringify(MISTAKE_TYPE_IDS)])(
  'recovers unusable hidden types %s and protects the last action',
  async (stored) => {
    setSetting('hidden_types', stored);
    mockParams = { roundId: source.store.start(profileId, 1, 1).state.round.id };
    await render(view(<Listen />));
    await press('word-1');
    for (const id of MISTAKE_TYPE_IDS) expect(screen.getByTestId(`type-${id}`)).toBeOnTheScreen();
    await press('mark-clear');
    await screen.rerender(view(<Settings />));
    for (const id of MISTAKE_TYPE_IDS.slice(1)) await press(`visible-${id}`);
    expect(screen.getByTestId('visible-forgot')).toBeDisabled();
    await press('visible-forgot');
    await screen.rerender(view(<Listen />));
    await press('word-1');
    expect(screen.getByTestId('type-forgot')).toBeEnabled();
    expect(screen.queryByTestId('type-skipped')).toBeNull();
  },
);

it.each(['en', 'ar'] as const)(
  'offers independent word targets with overlap and read-only review in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const ar = lang === 'ar';
    const handle = source.store.start(profileId, 1, 2);
    mockParams = { roundId: handle.state.round.id };
    await render(view(<Listen />));
    expect(screen.queryByTestId('individual-1')).toBeNull();
    await press('listen-more');
    expect(screen.getByTestId('individual-toggle')).not.toBeChecked();
    await press('individual-toggle');
    expect(screen.getByTestId('individual-toggle')).toBeChecked();
    await closeMenu();
    const word = () => screen.getByTestId('individual-1');
    expect(word()).toHaveStyle({ minHeight: 48, minWidth: 48 });
    expect(word()).toHaveAccessibleName(ar ? /α β.*١/ : /α β.*1/);
    await press('individual-3');
    await press('individual-1');
    expect(screen.getByTestId('individual-2')).toBeSelected();
    expect(word()).toHaveAccessibleName(ar ? /١–٣/ : /1–3/);
    await press('type-forgot');
    await press('individual-1');
    await press('type-skipped');
    expect(word()).toHaveAccessibleName(new RegExp(resources[lang].marking.mistakeTypes.forgot));
    expect(word()).toHaveAccessibleName(new RegExp(resources[lang].marking.mistakeTypes.skipped));
    await press('individual-1');
    await press('remove-forgot-1-3');
    await press('mark-undo');
    await press('mark-redo');
    await press('mark-undo');
    await press('round-finish');
    setSetting('hidden_types', '["forgot"]');
    await screen.rerender(view(<Review />));
    await press('individual-toggle');
    expect(word()).toHaveProp('accessibilityRole', 'text');
    expect(word()).toHaveAccessibleName(ar ? /١–٣/ : /1–3/);
    expect(word().props.onPress).toBeUndefined();
  },
);

it('dismisses the sheet on non-touch activation and leaves marking controls operable', async () => {
  const roundId = source.store.start(profileId, 9, 9).state.round.id;
  mockParams = { roundId };
  await render(view(<Listen />));
  await press('word-17');
  await press('marker-9');
  await press('listen-more');
  await press('weak-toggle');
  await closeMenu();
  expect(screen.queryByTestId('similar-close')).toBeNull();
  await press('marker-9');
  await press('type-forgot');
  expect(screen.queryByTestId('similar-close')).toBeNull();
  expect(source.store.load(roundId)!.state.marks).toHaveLength(1);
  await press('marker-9');
  await press('mark-undo');
  expect(screen.queryByTestId('similar-close')).toBeNull();
  expect(source.store.load(roundId)!.state.marks).toHaveLength(0);
});

function mockHardwareBack() {
  const events = jest.spyOn(BackHandler, 'addEventListener').mockReturnValue({ remove: jest.fn() });
  return () =>
    act(async () => {
      const [event, handler] = events.mock.calls.at(-1)!;
      expect(event).toBe('hardwareBackPress');
      expect(handler({ type: event, timeStamp: 1 })).toBe(true);
    });
}

it('dismisses the sheet first and confirms the arrow and hardware Back while listening', async () => {
  const back = mockHardwareBack();
  const alert = jest.spyOn(Alert, 'alert');
  mockParams = { roundId: source.store.start(profileId, 9, 9).state.round.id };
  await render(view(<Listen />));
  const exit = screen.getByTestId('round-exit');
  expect(exit).toHaveAccessibleName(resources.en.marking.leaveTitle);
  await press('marker-9');
  await back();
  expect(screen.queryByTestId('similar-close')).toBeNull();
  expect(alert).not.toHaveBeenCalled();
  await back();
  expect(alert).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalledWith('Leave the round?', resources.en.marking.leaveBody, [
    { text: 'Stay', style: 'cancel' },
    { text: 'Leave', onPress: expect.any(Function) },
  ]);
  expect(mockHome).not.toHaveBeenCalled();
  await act(async () => {
    alert.mock.calls[0]![2]![1]!.onPress!();
  });
  expect(mockHome).toHaveBeenCalledWith('/');
  await press('round-exit');
  expect(mockHome).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalledTimes(2);
  await act(async () => {
    alert.mock.calls[1]![2]![1]!.onPress!();
  });
  expect(mockHome).toHaveBeenCalledTimes(2);
});

it('keeps review and edit labels and handles Back without a prompt', async () => {
  const back = mockHardwareBack();
  const alert = jest.spyOn(Alert, 'alert');
  const handle = source.store.start(profileId, 1, 1);
  handle.dispatch({ kind: 'finish' });
  mockParams = { roundId: handle.state.round.id };
  await render(view(<Review />));
  expect(screen.getByTestId('round-exit')).toHaveAccessibleName('Home');
  await press('review-edit');
  expect(screen.getByTestId('round-exit')).toHaveAccessibleName('Done editing');
  expect(screen.getByTestId('round-finish')).toHaveAccessibleName('Done editing');
  await back();
  expect(mockHome).not.toHaveBeenCalled();
  expect(screen.getByTestId('review-edit')).toBeVisible();
  await back();
  expect(mockHome).toHaveBeenCalledWith('/');
  await press('round-exit');
  expect(mockHome).toHaveBeenCalledTimes(2);
  expect(alert).not.toHaveBeenCalled();
});

it.each(['en', 'ar'] as const)(
  'separates finish and hints only for one selected word in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const { rangeHint } = resources[lang].marking;
    mockParams = { roundId: source.store.start(profileId, 1, 1).state.round.id };
    await render(view(<Listen />));
    const actions = within(screen.getByTestId('mark-actions'));
    for (const id of ['mark-undo', 'mark-redo'])
      expect(actions.getByTestId(id)).toHaveStyle({ width: 48, height: 48 });
    expect(actions.queryByTestId('round-finish')).toBeNull();
    expect(within(screen.getByTestId('mark-finish-row')).getByTestId('round-finish')).toBeVisible();
    expect(screen.queryByText(rangeHint)).toBeNull();
    await press('word-1');
    expect(screen.getByText(rangeHint)).toBeVisible();
    expect(screen.getByText(rangeHint)).not.toHaveProp('accessibilityLiveRegion');
    await press('word-2');
    expect(screen.queryByText(rangeHint)).toBeNull();
  },
);

it('docks the palette only for a selection and tracks add, undo, redo and removal in the bar', async () => {
  mockParams = { roundId: source.store.start(profileId, 1, 2).state.round.id };
  await render(view(<Listen />));
  const count = () => screen.getByTestId('listen-count');
  expect(screen.getByText('1:1–1:2')).toBeVisible();
  expect(count()).toHaveTextContent('0 mistakes');
  expect(screen.queryByTestId('mark-panel')).toBeNull();
  expect(screen.getByTestId('mark-redo')).toBeDisabled();
  await press('word-1');
  expect(screen.getByTestId('mark-panel')).toBeVisible();
  expect(screen.queryByTestId('round-finish')).toBeNull();
  await press('type-forgot');
  expect(count()).toHaveTextContent('1 mistake');
  expect(screen.queryByTestId('mark-panel')).toBeNull();
  await press('mark-undo');
  expect(count()).toHaveTextContent('0 mistakes');
  await press('mark-redo');
  expect(count()).toHaveTextContent('1 mistake');
  await press('word-1');
  await press('remove-forgot-1-1');
  expect(count()).toHaveTextContent('0 mistakes');
  await press('listen-more');
  expect(screen.queryByTestId('listen-tips')).toBeNull();
});

it('reopens skipped tips without repeating handover and applies the saved scale immediately', async () => {
  mockParams = { roundId: source.store.start(profileId, 10, 10).state.round.id, fresh: '1' };
  await render(view(<Listen />));
  await press('listen-handover-dismiss');
  await press('tips-skip');
  await press('listen-more');
  await press('size-larger');
  await press('listen-tips');
  expect(screen.queryByTestId('listen-menu')).toBeNull();
  expect(screen.queryByTestId('handover-body')).toBeNull();
  expect(screen.getByTestId('compared-11')).toHaveStyle({ fontSize: 28 });
  expect(screen.getByTestId('ayah-10')).toHaveStyle({ fontSize: 35 });
  await screen.rerender(view(<Settings />));
  expect(screen.getByTestId('size-value')).toHaveTextContent('125%');
});

it('distinguishes unchanged and increased counts on the same passage', async () => {
  setSetting('theme', 'light');
  source.store.start(profileId, 1, 1, 1).dispatch({ kind: 'finish' }, 2);
  const same = source.store.start(profileId, 1, 1, 3);
  same.dispatch({ kind: 'finish' }, 4);
  mockParams = { roundId: same.state.round.id };
  await render(view(<Review />));
  expect(screen.getByTestId('review-comparison')).toHaveTextContent(resources.en.marking.same);
  expect(screen.getByTestId('review-comparison')).toHaveStyle({ color: palettes.light.textMuted });
  const more = source.store.start(profileId, 1, 1, 5);
  more.dispatch({ kind: 'tap', word: 1 }, 6);
  more.dispatch({ kind: 'toggle', type: 'forgot' }, 7);
  more.dispatch({ kind: 'finish' }, 8);
  mockParams = { roundId: more.state.round.id };
  await screen.rerender(view(<Review />));
  expect(screen.getByTestId('review-comparison')).toHaveTextContent('1 more than last time');
  expect(screen.getByTestId('review-comparison')).toHaveStyle({ color: palettes.light.danger });
  expect(screen.getByTestId('icon-up')).toBeVisible();
});

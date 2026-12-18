import { render, screen } from '@testing-library/react-native';
import History from '@/app/passage/[passageId]';
import RangePicker from '@/app/range-picker';
import Handover from '@/app/round/handover';
import Review from '@/app/round/review';
import Tips from '@/app/round/tips';
import WeakSpots from '@/app/weak-spots';
import { initI18n, resources } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

const mockRedirect = jest.fn();
const mockPassages = jest.fn();
jest.mock('@/passages/PassageProvider', () => ({ usePassages: () => mockPassages() }));
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  Redirect: ({ href }: { href: string }) => {
    mockRedirect(href);
    return null;
  },
  useLocalSearchParams: () => ({ roundId: 'round' }),
  useRouter: () => ({ dismissTo: jest.fn() }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/db/profiles', () => ({
  profiles: () => ({ read: () => ({ current: { id: 'current' } }) }),
}));
jest.mock('@shopify/flash-list', () => ({ FlashList: jest.requireActual('react-native').FlatList }));

beforeEach(() => {
  mockRedirect.mockClear();
  setSetting('language', 'en');
  initI18n();
});

const { notice } = resources.en.screens;
it.each([RangePicker, WeakSpots, History, Handover, Tips, Review])(
  '%p distinguishes loading, failure and intentionally absent data',
  async (Route) => {
    const source = mockPassages.mockReturnValue('loading');
    const view = () => (
      <ThemeProvider>
        <Route />
      </ThemeProvider>
    );
    await render(view());
    expect(screen.getByTestId('loading')).toBeVisible();
    source.mockReturnValue('error');
    await screen.rerender(view());
    expect(screen.getByTestId('notice-text')).toHaveTextContent(notice.error);
    expect(mockRedirect).not.toHaveBeenCalled();
    source.mockReturnValue(null);
    await screen.rerender(view());
    expect(mockRedirect).toHaveBeenCalledWith('/');
    expect(screen.queryByTestId('notice-text')).toBeNull();
  },
);

it.each([
  { status: 'done', profileId: 'other', reason: 'profile' },
  { status: 'active', profileId: 'other', reason: 'redirect' },
  { status: 'done', profileId: 'current', reason: 'version' },
  { status: null, profileId: 'current', reason: 'missing' },
] as const)('review handles $reason in validation order', async ({ status, profileId, reason }) => {
  const round = { status, profileId, quranDataVersion: 'old' };
  const load = () => (status ? { state: { round } } : undefined);
  mockPassages.mockReturnValue({ version: 'new', store: { load } });
  await render(
    <ThemeProvider>
      <Review />
    </ThemeProvider>,
  );
  if (reason === 'redirect') {
    expect(mockRedirect).toHaveBeenCalledWith('/');
    expect(screen.queryByTestId('notice-text')).toBeNull();
  } else {
    expect(mockRedirect).not.toHaveBeenCalled();
    expect(screen.getByTestId('notice-text')).toHaveTextContent(notice[reason]);
  }
});

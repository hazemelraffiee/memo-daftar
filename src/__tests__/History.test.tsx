import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { profiles } from '@/db/profiles';
import { initI18n, resources } from '@/i18n';
import { History } from '@/passages/History';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { recoverySource } from '../../test/recovery';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ Stack: { Screen: () => null }, useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

it('removes a blocked attempt and refreshes the history and trend after confirmation', async () => {
  const source = recoverySource();
  const alert = jest.spyOn(Alert, 'alert');
  try {
    setSetting('language', 'en');
    initI18n();
    const profile = profiles().add('Noor', '#111111').current!;
    const handle = source.store.start(profile.id, 1, 2);
    handle.dispatch({ kind: 'finish' });
    const { id, passageId } = handle.state.round;
    const passage = source.read.passageFor(profile.id, passageId)!;
    await render(
      <ThemeProvider>
        <History source={{ ...source, version: 'different' }} passage={passage} name={profile.name} />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('history-chart').props.accessibilityLabel).toContain(
      resources.en.screens.passage.axisNote,
    );
    const button = `history-blocked-delete-${id}`;
    expect(screen.getByText(resources.en.marking.blocked)).toBeVisible();
    await fireEvent.press(screen.getByTestId(button));
    expect(source.store.load(id)).toBeDefined();
    expect(alert.mock.calls[0]![1]).toBe(resources.en.marking.confirm);
    await act(() => alert.mock.calls[0]![2]![1]!.onPress!());
    expect(source.store.load(id)).toBeUndefined();
    expect(screen.queryByTestId(button)).toBeNull();
    expect(screen.queryByText(resources.en.screens.passage.trend)).toBeNull();
    expect(screen.getByTestId('history-empty')).toBeVisible();
  } finally {
    alert.mockRestore();
    source.client.closeSync();
  }
});

it('restarts the original range and opens a saved round with history as its exit', async () => {
  const source = recoverySource();
  try {
    setSetting('language', 'en');
    initI18n();
    const profile = profiles().add('Noor', '#111111').current!;
    const handle = source.store.start(profile.id, 1, 2);
    handle.dispatch({ kind: 'next' });
    handle.dispatch({ kind: 'finish' });
    const { id, passageId } = handle.state.round;
    const passage = source.read.passageFor(profile.id, passageId)!;
    await render(
      <ThemeProvider>
        <History source={source} passage={passage} name={profile.name} />
      </ThemeProvider>,
    );
    expect(screen.getByText(resources.en.screens.passage.axisNote)).toBeVisible();
    expect(screen.queryByTestId('history-empty-start')).toBeNull();
    await fireEvent.press(screen.getByTestId('history-start-again'));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/range-picker',
      params: { startAyah: 1, endAyah: 2 },
    });
    await fireEvent.press(screen.getByTestId('saved-0'));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/round/review',
      params: { roundId: id, historyId: passageId },
    });
  } finally {
    source.client.closeSync();
  }
});

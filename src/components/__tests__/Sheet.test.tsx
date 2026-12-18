import { render, screen, fireEvent } from '@testing-library/react-native';
import { initI18n, resources } from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Sheet } from '../Sheet';
import { focusAfterLayout } from '../focus';

jest.mock('../focus', () => ({ focusAfterLayout: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 20 }) }));
it('focuses the heading on show and handles scrim and hardware dismissal', async () => {
  const lang = initI18n();
  const close = jest.fn();
  await render(
    <ThemeProvider>
      <Sheet visible title="Options" testID="sheet" onClose={close}>
        {null}
      </Sheet>
    </ThemeProvider>,
  );
  const panel = screen.getByTestId('sheet');
  expect(panel).toHaveStyle({ paddingBottom: 36 });
  expect(screen.getByRole('header')).toHaveTextContent('Options');
  await fireEvent(screen.getByTestId('sheet-modal'), 'show');
  expect(focusAfterLayout).toHaveBeenCalled();
  await fireEvent(screen.getByTestId('sheet-modal'), 'requestClose');
  expect(close).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: resources[lang].common.close }));
  expect(close).toHaveBeenCalledTimes(2);
});

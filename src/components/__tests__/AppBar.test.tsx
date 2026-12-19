import { render, screen, fireEvent } from '@testing-library/react-native';
import { initI18n, resources } from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { AppBar, headerIcon } from '../AppBar';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 28 }) }));
it('provides localised navigation and a working header action', async () => {
  const lang = initI18n();
  const back = jest.fn(),
    action = jest.fn();
  await render(
    <ThemeProvider>
      <AppBar
        title="Round"
        subtitle="Page"
        onBack={back}
        actions={headerIcon({ name: 'more', accessibilityLabel: 'Options', onPress: action })}
      />
    </ThemeProvider>,
  );
  expect(screen.getByRole('header')).toHaveTextContent('Round');
  expect(screen.getByText('Page').parent?.parent).toHaveStyle({ paddingTop: 28 });
  await fireEvent.press(screen.getByRole('button', { name: resources[lang].common.back }));
  await fireEvent.press(screen.getByRole('button', { name: 'Options' }));
  expect(back).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledTimes(1);
});

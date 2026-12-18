import { render, screen, fireEvent } from '@testing-library/react-native';
import { initI18n } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { IconButton } from '../IconButton';

it('labels the disabled target and formats its count', async () => {
  setSetting('language', 'ar');
  initI18n();
  const press = jest.fn();
  await render(
    <ThemeProvider>
      <IconButton
        name="more"
        accessibilityLabel="Options"
        testID="menu"
        disabled
        badge={12}
        onPress={press}
      />
    </ThemeProvider>,
  );
  const button = screen.getByRole('button', { name: 'Options' });
  expect(button).toBe(screen.getByTestId('menu'));
  expect(button).toHaveStyle({ width: 48, height: 48, opacity: 0.38 });
  expect(button).toHaveTextContent('١٢');
  await fireEvent.press(button);
  expect(press).not.toHaveBeenCalled();
});

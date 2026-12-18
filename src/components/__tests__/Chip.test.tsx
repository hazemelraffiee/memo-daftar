import { render, screen, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Chip } from '../Chip';

it('exposes the selected filter and extends its touch area', async () => {
  const press = jest.fn();
  await render(
    <ThemeProvider>
      <Chip selected icon="book" label="Page" testID="page" onPress={press} />
    </ThemeProvider>,
  );
  const chip = screen.getByTestId('page');
  expect(chip).toBeSelected();
  expect(chip).toHaveProp('hitSlop', { top: 8, bottom: 8 });
  expect(screen.getByTestId('icon-book')).toBeVisible();
  await fireEvent.press(chip);
  expect(press).toHaveBeenCalledTimes(1);
});

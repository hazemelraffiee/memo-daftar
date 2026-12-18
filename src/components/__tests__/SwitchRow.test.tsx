import { render, screen, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { SwitchRow } from '../SwitchRow';

it.each([true, false])('exposes a single toggle with checked=%s', async (value) => {
  const change = jest.fn();
  await render(
    <ThemeProvider>
      <SwitchRow testID="tips" title="Tips" value={value} onValueChange={change} />
    </ThemeProvider>,
  );
  const row = screen.getByRole('switch', { checked: value });
  expect(row).toBe(screen.getByTestId('tips'));
  expect(screen.getByTestId('tips-switch', { includeHiddenElements: true })).toHaveProp('value', value);
  await fireEvent.press(screen.getByText('Tips'));
  expect(change).toHaveBeenCalledTimes(1);
  expect(change).toHaveBeenCalledWith(!value);
});

import { render, screen, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Segmented } from '../Segmented';

it('reports one checked choice and dispatches the other value', async () => {
  const change = jest.fn();
  await render(
    <ThemeProvider>
      <Segmented
        options={[
          { label: 'Light', value: 1 },
          { label: 'Dark', value: 2, testID: 'dark' },
        ]}
        value={1}
        onChange={change}
      />
    </ThemeProvider>,
  );
  expect(screen.getByRole('radio', { checked: true })).toHaveTextContent('Light');
  const dark = screen.getByRole('radio', { checked: false });
  expect(dark).toHaveProp('hitSlop', { top: 4, bottom: 4 });
  await fireEvent.press(dark);
  expect(change).toHaveBeenCalledWith(2);
});

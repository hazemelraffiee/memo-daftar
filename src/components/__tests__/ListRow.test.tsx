import { render, screen, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { palettes } from '@/theme/tokens';
import { ListRow } from '../ListRow';

it('separates static values from destructive actions', async () => {
  const press = jest.fn();
  await render(
    <ThemeProvider>
      <ListRow title="Theme" trailing="Dark" />
      <ListRow
        leading="trash"
        title="Delete"
        subtitle="All"
        destructive
        divider
        trailing="chevron"
        onPress={press}
      />
    </ThemeProvider>,
  );
  expect(screen.getByText('Dark')).toBeVisible();
  expect(screen.getByText('Delete')).toHaveStyle({ color: palettes.light.danger });
  expect(screen.getByTestId('icon-chevron')).toBeVisible();
  const button = screen.getByRole('button');
  expect(button).toHaveStyle({ minHeight: 56 });
  await fireEvent.press(screen.getByText('All'));
  expect(press).toHaveBeenCalledTimes(1);
});

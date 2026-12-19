import { palettes } from '@/theme/tokens';
import { render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Button } from '../Button';

it.each([true, false])('keeps selected and disabled %s while preserving caller state', async (value) => {
  await render(
    <ThemeProvider>
      <Button
        label="Details"
        selected={value}
        disabled={value}
        accessibilityState={{ selected: !value, disabled: !value, expanded: true, busy: true }}
      />
    </ThemeProvider>,
  );
  expect(screen.getByRole('button')).toHaveProp(
    'accessibilityState',
    expect.objectContaining({ selected: value, disabled: value, expanded: true, busy: true }),
  );
});

it('retains the primary fill when disabled and uses a check icon for selection', async () => {
  await render(
    <ThemeProvider>
      <Button label="One" kind="primary" disabled />
      <Button selected label="Two" icon="plus" />
    </ThemeProvider>,
  );
  expect(screen.getByRole('button', { name: 'One' })).toHaveStyle({
    opacity: 0.38,
    backgroundColor: palettes.light.primary,
  });
  expect(screen.getByRole('button', { name: 'Two' })).toHaveTextContent(/^Two$/);
  expect(screen.getByTestId('icon-check')).toBeVisible();
  expect(screen.queryByTestId('icon-plus')).toBeNull();
});
it('styles full text and outlined danger actions', async () => {
  await render(
    <ThemeProvider>
      <Button label="Add" kind="text" full icon="plus" />
      <Button kind="danger" label="Delete" />
    </ThemeProvider>,
  );
  expect(screen.getByRole('button', { name: 'Add' })).toHaveStyle({ width: '100%', borderWidth: 0 });
  expect(screen.getByTestId('icon-plus')).toBeVisible();
  expect(screen.getByText('Add')).toHaveStyle({ color: palettes.light.primary });
  expect(screen.getByRole('button', { name: 'Delete' })).toHaveStyle({
    borderColor: palettes.light.danger,
    borderWidth: 1,
  });
  expect(screen.getByText('Delete')).toHaveStyle({ color: palettes.light.danger });
});

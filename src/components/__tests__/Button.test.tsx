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

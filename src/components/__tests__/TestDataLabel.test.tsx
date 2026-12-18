import { render, screen } from '@testing-library/react-native';
import { initI18n } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { shouldShowTestDataLabel, TestDataLabel } from '../TestDataLabel';

it.each([
  ['en', 'Synthetic test data · Not Quran text'],
  ['ar', 'بيانات اختبار مصطنعة وليست نصًّا قرآنيًّا'],
] as const)('shows the synthetic data warning in %s', async (lang, warning) => {
  setSetting('language', lang);
  initI18n();
  await render(
    <ThemeProvider>
      <TestDataLabel testID="warning" />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('warning')).toHaveTextContent(warning);
});

it('hides the warning when the flag is off', () => {
  expect(shouldShowTestDataLabel(false)).toBe(false);
});

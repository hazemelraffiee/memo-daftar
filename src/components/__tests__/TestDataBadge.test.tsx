import { render, screen } from '@testing-library/react-native';
import { initI18n, resources } from '@/i18n';
import { setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { palettes, withAlpha } from '@/theme/tokens';
import { contrast, over } from '../../../scripts/colors/math';
import { TestDataBadge, showBadge } from '../TestDataBadge';

it.each([
  ['en', 'light'],
  ['ar', 'dark'],
] as const)('keeps the complete %s warning readable on %s surfaces', async (lang, theme) => {
  setSetting('language', lang);
  setSetting('theme', theme);
  initI18n();
  await render(
    <ThemeProvider>
      <TestDataBadge testID="warning" />
    </ThemeProvider>,
  );
  const badge = screen.getByTestId('warning');
  expect(badge).toHaveTextContent(resources[lang].screens.rangePicker.test);
  const colors = palettes[theme];
  const tint = withAlpha(colors.accent, 0.22);
  expect(badge).toHaveStyle({ backgroundColor: tint, color: colors.text });
  for (const base of [colors.surface, colors.background, colors.surfaceAlt])
    expect(contrast(colors.text, over(tint, base))).toBeGreaterThanOrEqual(4.5);
});

it('hides the warning when the flag is off', () => {
  expect(showBadge(false)).toBe(false);
});

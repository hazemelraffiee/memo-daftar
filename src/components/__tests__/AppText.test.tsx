import { render, screen } from '@testing-library/react-native';

import { ThemeProvider } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';

import { AppText } from '../AppText';

describe('AppText', () => {
  it('renders UI text in the Plex family for the chosen weight', async () => {
    await render(
      <ThemeProvider>
        <AppText weight="bold">دفتر الحفظ</AppText>
      </ThemeProvider>,
    );
    expect(screen.getByText('دفتر الحفظ')).toHaveStyle({ fontFamily: fonts.uiBold });
  });
});

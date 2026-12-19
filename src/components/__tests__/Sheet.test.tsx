import { setSetting } from '@/settings/store';
import { StyleSheet } from 'react-native';
import { ListRow } from '../ListRow';
import { render, screen, fireEvent } from '@testing-library/react-native';
import { initI18n, resources } from '@/i18n';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Sheet } from '../Sheet';
import { focusAfterLayout } from '../focus';

jest.mock('../focus', () => ({ focusAfterLayout: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 20 }) }));
it('focuses the heading on show and handles scrim and hardware dismissal', async () => {
  const lang = initI18n();
  const close = jest.fn();
  await render(
    <ThemeProvider>
      <Sheet visible title="Options" testID="sheet" onClose={close}>
        {null}
      </Sheet>
    </ThemeProvider>,
  );
  const panel = screen.getByTestId('sheet');
  expect(panel).toHaveStyle({ paddingBottom: 36 });
  expect(screen.getByRole('header')).toHaveTextContent('Options');
  await fireEvent(screen.getByTestId('sheet-modal'), 'show');
  expect(focusAfterLayout).toHaveBeenCalled();
  await fireEvent(screen.getByTestId('sheet-modal'), 'requestClose');
  expect(close).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: resources[lang].common.close }));
  expect(close).toHaveBeenCalledTimes(2);
});

it('uses the dark sheet surface and row inks', async () => {
  setSetting('theme', 'dark');
  initI18n();
  await render(
    <ThemeProvider>
      <Sheet visible title="Options" testID="sheet" onClose={jest.fn()}>
        <ListRow title="Theme" subtitle="Dark" />
        <ListRow destructive title="Delete" onPress={jest.fn()} />
      </Sheet>
    </ThemeProvider>,
  );
  const ink = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).color;
  expect({
    surface: StyleSheet.flatten(screen.getByTestId('sheet').props.style).backgroundColor,
    heading: ink('Options'),
    title: ink('Theme'),
    subtitle: ink('Dark'),
    destructive: ink('Delete'),
  }).toMatchInlineSnapshot(`
   {
     "destructive": "#EC998E",
     "heading": "#EDE7DA",
     "subtitle": "#A8A091",
     "surface": "#1E1B18",
     "title": "#EDE7DA",
   }
  `);
});

import { render, screen } from '@testing-library/react-native';
import { I18nManager, StyleSheet } from 'react-native';
import { MISTAKE_TYPE_IDS } from '@/domain/mistakeTypes';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Icon, type IconName } from '../Icon';

const arrows: IconName[] = ['back', 'forward', 'chevron', 'undo', 'redo', 'play'];
const names: IconName[] = [
  ...arrows,
  'up',
  'down',
  'close',
  'more',
  'settings',
  'plus',
  'minus',
  'check',
  'search',
  'lock',
  'trash',
  'edit',
  'archive',
  'person',
  'swap',
  'info',
  'trend',
  'book',
  'grid',
  'expand',
  ...MISTAKE_TYPE_IDS.map((id) => `type-${id}` as const),
];
afterEach(() => jest.restoreAllMocks());
it.each([true, false])('renders every decorative icon with directional mirroring for RTL=%s', async (rtl) => {
  jest.replaceProperty(I18nManager, 'isRTL', rtl);
  await render(
    <ThemeProvider>
      {names.map((name) => (
        <Icon key={name} name={name} />
      ))}
    </ThemeProvider>,
  );
  for (const name of names) {
    const icon = screen.getByTestId(`icon-${name}`);
    expect(icon).toHaveProp('accessible', false);
    expect(icon).toHaveProp('importantForAccessibility', 'no');
    expect(StyleSheet.flatten(icon.props.style)?.transform).toEqual(
      rtl && arrows.includes(name) ? [{ scaleX: -1 }] : undefined,
    );
    expect(icon.children).toHaveLength(1);
  }
});
it('allows a directional icon to stay fixed', async () => {
  jest.replaceProperty(I18nManager, 'isRTL', true);
  await render(
    <ThemeProvider>
      <Icon name="play" mirrored={false} />
    </ThemeProvider>,
  );
  expect(StyleSheet.flatten(screen.getByTestId('icon-play').props.style)?.transform).toBeUndefined();
});

import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { Section } from '../Section';
import { AppText } from '../AppText';

it('groups visible children under a heading with a hairline between them', async () => {
  await render(
    <ThemeProvider>
      <Section title="Settings">
        {null}
        <AppText>First</AppText>
        <AppText>Second</AppText>
      </Section>
    </ThemeProvider>,
  );
  expect(screen.getByRole('header')).toHaveTextContent('Settings');
  expect(screen.getByText('First').parent?.props.style).toBeFalsy();
  expect(screen.getByText('Second').parent).toHaveStyle({ borderTopWidth: StyleSheet.hairlineWidth });
});

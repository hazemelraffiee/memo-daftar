import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Avatar } from '@/profiles/Avatar';
import { profileColors } from '@/theme/profileColors';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { contrast } from '../../../scripts/colors/math';

it.each([...Object.values(profileColors), '#FFFFFF', '#767676', '#777777'])(
  'keeps the initial readable on %s',
  async (color) => {
    await render(
      <ThemeProvider>
        <Avatar name="نور" color={color} />
      </ThemeProvider>,
    );
    const ink = StyleSheet.flatten(screen.getByText('ن', { includeHiddenElements: true }).props.style).color;
    expect(contrast(ink, color)).toBeGreaterThanOrEqual(4.5);
  },
);

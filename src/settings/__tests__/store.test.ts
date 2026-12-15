import { getSetting, setSetting } from '../store';

describe('settings store', () => {
  it('round-trips and deletes values', () => {
    expect(getSetting('theme')).toBeNull();
    setSetting('theme', 'dark');
    expect(getSetting('theme')).toBe('dark');
    setSetting('theme', 'light');
    expect(getSetting('theme')).toBe('light');
    setSetting('theme', null);
    expect(getSetting('theme')).toBeNull();
  });
});

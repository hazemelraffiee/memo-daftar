import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { getDocumentAsync } from 'expo-document-picker';
import { shareAsync } from 'expo-sharing';
import { Alert } from 'react-native';
import BackupScreen from '@/app/settings/backup';
import { exportFile } from '@/db/backup';
import { profiles } from '@/db/profiles';
import { profile, setting } from '@/db/schema';
import { getUserDb } from '@/db/user';
import { initI18n, resources } from '@/i18n';
import { getSetting, setSetting } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

const mockDelete = jest.fn(),
  mockWrite = jest.fn();
let mockBytes: Uint8Array;
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-sharing', () => ({ shareAsync: jest.fn() }));
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'cache' },
  Directory: class {
    create() {}
    list() {
      return [];
    }
  },
  File: class {
    uri: string;
    constructor(path: string, name?: string) {
      this.uri = name ?? path;
    }
    create() {}
    exists = true;
    get size() {
      return mockBytes.length;
    }
    bytes() {
      return mockBytes;
    }
    delete = mockDelete;
    write = mockWrite;
  },
}));
jest.mock('expo-router', () => ({ Stack: { Screen: () => null } }));
jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));
const press = (id: string) => fireEvent.press(screen.getByTestId(id));
const db = getUserDb();
let data: string;
function pick(input: string) {
  mockBytes = new TextEncoder().encode(input);
  jest.mocked(getDocumentAsync).mockResolvedValue({
    canceled: false,
    assets: [{ name: 'Test.memodaftar', uri: 'copy', lastModified: 0 }],
  });
}
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  db.delete(profile).run();
  db.delete(setting).run();
  profiles().add('Noor', '#223344');
  setSetting('theme', 'dark');
  data = exportFile('test');
  pick(data);
  db.delete(profile).run();
  db.delete(setting).run();
});
afterEach(() => {
  jest.restoreAllMocks();
});

it.each(['ar', 'en'] as const)(
  'shows a private preview and waits for explicit replacement in %s',
  async (lang) => {
    setSetting('language', lang);
    initI18n();
    const t = resources[lang].backup;
    profiles().add('Mira', '#223344');
    await render(
      <ThemeProvider>
        <BackupScreen />
      </ThemeProvider>,
    );
    await press('backup-export');
    expect(shareAsync).toHaveBeenCalledWith(
      expect.stringMatching(/\.memodaftar$/),
      expect.objectContaining({ dialogTitle: t.export }),
    );
    expect(mockWrite.mock.calls[0]![0]).toContain('Mira');
    await press('backup-import');
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(screen.getByText(t.preview)).toBeVisible();
    expect(screen.getByRole('button', { name: t.merge })).toBeVisible();
    await press('backup-merge');
    expect(Alert.alert).toHaveBeenCalledWith(t.confirmMerge, expect.any(String), expect.any(Array));
    await press('backup-cancel');
    expect(profiles().read().current?.name).toBe('Mira');
    await press('backup-import');
    await press('backup-replace');
    const [title, , buttons] = jest.mocked(Alert.alert).mock.calls.at(-1)!;
    expect(title).toBe(t.confirmReplace);
    expect(buttons?.[0]?.style).toBe('cancel');
    expect(profiles().read().current?.name).toBe('Mira');
    await act(() => buttons![1]!.onPress!());
    expect(screen.getByText(t.done)).toBeVisible();
    expect(profiles().read().current?.name).toBe('Noor');
    expect(getSetting('language')).toBe(lang);
    expect(getSetting('theme')).toBe('dark');
  },
  20000,
);

it('cancels the picker silently and reports invalid bytes, incompatible schema and read errors without data', async () => {
  setSetting('language', 'en');
  initI18n();
  const t = resources.en.backup;
  await render(
    <ThemeProvider>
      <BackupScreen />
    </ThemeProvider>,
  );
  expect(screen.queryByTestId('backup-export')).toBeNull();
  jest.mocked(getDocumentAsync).mockResolvedValueOnce({ canceled: true, assets: null });
  await press('backup-import');
  expect(Alert.alert).not.toHaveBeenCalled();
  mockBytes = Uint8Array.of(255);
  await press('backup-import');
  expect(Alert.alert).toHaveBeenLastCalledWith(t.invalid);
  pick(data.replace('"schemaVersion":1', '"schemaVersion":2'));
  await press('backup-import');
  expect(Alert.alert).toHaveBeenLastCalledWith(t['newer-version']);
  jest.mocked(getDocumentAsync).mockRejectedValueOnce(new Error('private'));
  await press('backup-import');
  expect(Alert.alert).toHaveBeenLastCalledWith(t.readError);
  expect(profiles().read().current).toBeUndefined();
});

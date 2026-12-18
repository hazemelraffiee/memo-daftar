import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { reloadAppAsync } from 'expo';
import { getDocumentAsync } from 'expo-document-picker';
import { shareAsync } from 'expo-sharing';
import { Alert } from 'react-native';
import BackupScreen from '@/app/settings/backup';
import { passageScale, weakSpotsEnabled, visibleTypes } from '@/settings/passage';
import { exportFile, previewFile } from '@/db/backup';
import { profiles } from '@/db/profiles';
import { profile, setting } from '@/db/schema';
import { getUserDb } from '@/db/user';
import { initI18n, resources } from '@/i18n';
import { getSetting, setSetting, tipsEnabled } from '@/settings/store';
import { ThemeProvider } from '@/theme/ThemeProvider';

const mockDelete = jest.fn(),
  mockWrite = jest.fn();
let mockBytes: Uint8Array;
jest.mock('expo', () => ({ ...jest.requireActual('expo'), reloadAppAsync: jest.fn() }));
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
    expect(screen.getByText(resources[lang].settings.systemBackup)).toBeVisible();
    await press('backup-export');
    expect(shareAsync).toHaveBeenCalledWith(
      expect.stringMatching(/\.memodaftar$/),
      expect.objectContaining({ dialogTitle: t.export }),
    );
    expect(mockWrite.mock.calls[0]![0]).toContain('Mira');
    await press('backup-import');
    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(screen.getByText(t.preview)).toBeVisible();
    expect(screen.getByLabelText([t.profiles, lang === 'ar' ? '١' : '1'].join(' · '))).toBeVisible();
    expect(screen.getByLabelText([t.marks, lang === 'ar' ? '٠' : '0'].join(' · '))).toBeVisible();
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
    expect(screen.getByTestId('restore-scroll')).toContainElement(screen.getByTestId('backup-finish'));
    await fireEvent(screen.getByTestId('restore-modal'), 'requestClose');
    expect(screen.queryByTestId('backup-import')).toBeNull();
    jest.mocked(reloadAppAsync).mockRejectedValueOnce(new Error('test'));
    await press('backup-finish');
    expect(Alert.alert).toHaveBeenLastCalledWith(t.restartError);
    expect(screen.getByRole('button', { name: t.restart })).toBeEnabled();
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
  expect(screen.getByText(resources.en.settings.systemBackup)).toBeVisible();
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

it.each(['merge', 'replace'] as const)(
  'reads restored preferences after %s without importing language',
  (mode) => {
    setSetting('language', 'en');
    setSetting('rtl_reload_guard', 'en');
    setSetting('quran_font_scale', '0.75');
    setSetting('round_weak_local', 'true');
    const incoming = JSON.parse(data);
    Object.assign(incoming.settings, {
      language: 'ar',
      rtl_reload_guard: 'ar',
      quran_font_scale: '2',
      tips_enabled: '0',
      show_weak_spots_default: 'false',
      hidden_types: '["wrong_word","vowel"]',
    });
    previewFile(JSON.stringify(incoming)).confirm(mode);
    expect(initI18n()).toBe('en');
    expect(getSetting('rtl_reload_guard')).toBe('en');
    expect(passageScale()).toBe(mode === 'merge' ? 0.75 : 2);
    expect(weakSpotsEnabled()).toBe(false);
    expect(weakSpotsEnabled('local')).toBe(mode === 'merge');
    expect(tipsEnabled()).toBe(false);
    expect(visibleTypes()).toEqual(['forgot', 'skipped', 'tajweed', 'hesitation', 'mutashabih']);
    const portable = JSON.parse(exportFile('test')).settings;
    expect(portable).not.toHaveProperty('language');
    expect(portable).not.toHaveProperty('rtl_reload_guard');
    expect(portable).not.toHaveProperty('round_weak_local');
  },
);

it('keeps following the device locale on first restore and resets absent preferences', () => {
  const device = initI18n();
  setSetting('hidden_types', '["forgot"]');
  setSetting('quran_font_scale', '1.75');
  setSetting('show_weak_spots_default', 'false');
  setSetting('tips_enabled', 'false');
  previewFile(data).confirm('replace');
  expect(getSetting('language')).toBeNull();
  expect(initI18n()).toBe(device);
  expect(passageScale()).toBe(1);
  expect(visibleTypes()).toHaveLength(7);
  expect(weakSpotsEnabled()).toBe(true);
  expect(tipsEnabled()).toBe(true);
});

it('announces both backup buttons as busy and disabled while the picker is open', async () => {
  initI18n();
  profiles().add('Mira', '#223344');
  let cancel!: () => void;
  jest.mocked(getDocumentAsync).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        cancel = () => resolve({ canceled: true, assets: null });
      }),
  );
  await render(
    <ThemeProvider>
      <BackupScreen />
    </ThemeProvider>,
  );
  await press('backup-import');
  for (const id of ['backup-import', 'backup-export']) {
    expect(screen.getByTestId(id)).toHaveProp(
      'accessibilityState',
      expect.objectContaining({ busy: true, disabled: true }),
    );
  }
  await act(() => cancel());
  expect(screen.getByTestId('backup-import')).toBeEnabled();
});

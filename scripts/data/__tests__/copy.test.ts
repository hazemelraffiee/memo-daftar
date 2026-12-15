import { importDatabaseFromAssetAsync, openDatabaseAsync } from 'expo-sqlite';
import { readSynthetic } from '../../../src/dev/synthetic';
import { version } from '../synthetic.json';

jest.mock('expo-sqlite', () => ({
  importDatabaseFromAssetAsync: jest.fn(),
  openDatabaseAsync: jest.fn(),
}));

const open = jest.mocked(openDatabaseAsync);
const copy = jest.mocked(importDatabaseFromAssetAsync);
const counts = { surahs: 114, ayahs: 6236, words: 77429, groups: 1349, pairs: 565 };

function connection(value: string) {
  const db = {
    execAsync: jest.fn(),
    getFirstAsync: jest.fn().mockResolvedValueOnce({ value }).mockResolvedValueOnce(counts),
    closeAsync: jest.fn(),
  };
  open.mockResolvedValueOnce(db as unknown as Awaited<ReturnType<typeof open>>);
  return db;
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('uses query-only mode and keeps a current copy', async () => {
  const db = connection(version);
  await expect(readSynthetic(7)).resolves.toEqual(counts);
  expect(copy).toHaveBeenCalledTimes(1);
  expect(copy).toHaveBeenCalledWith('quran.db', { assetId: 7 });
  expect(db.execAsync).toHaveBeenCalledWith('PRAGMA query_only=ON');
  expect(db.closeAsync).toHaveBeenCalledTimes(1);
});

test('closes stale copy before replacement and checks the new version', async () => {
  const old = connection('old');
  const current = connection(version);
  await expect(readSynthetic(7)).resolves.toEqual(counts);
  expect(copy).toHaveBeenLastCalledWith('quran.db', { assetId: 7, forceOverwrite: true });
  expect(old.closeAsync.mock.invocationCallOrder[0]).toBeLessThan(copy.mock.invocationCallOrder[1]!);
  expect(current.closeAsync).toHaveBeenCalledTimes(1);
});

test('retries unreadable copy once and refuses unexpected replacement', async () => {
  open.mockRejectedValueOnce(new Error('corrupt'));
  const bad = connection('wrong');
  await expect(readSynthetic(7)).rejects.toThrow('Unexpected synthetic data version');
  expect(copy).toHaveBeenCalledTimes(2);
  expect(bad.closeAsync).toHaveBeenCalledTimes(1);
});

import { newId } from '../id';

jest.mock('expo-crypto', () => ({
  getRandomValues: (bytes: Uint8Array) => jest.requireActual('node:crypto').randomFillSync(bytes),
}));

it('generates distinct UUIDv7 ids with the epoch millisecond prefix and RFC variant', () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(1700000000000);
  try {
    const ids = Array.from({ length: 100 }, newId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^018bcfe5-6800-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    now.mockReturnValue(1700000000001);
    expect(newId() > ids.sort().at(-1)!).toBe(true);
  } finally {
    now.mockRestore();
  }
});

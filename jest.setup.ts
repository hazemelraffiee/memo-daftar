// In-memory stand-in for the synchronous expo-sqlite API used by src/settings/store.ts.
jest.mock('expo-sqlite', () => {
  const rows = new Map<string, string>();
  return {
    openDatabaseSync: () => ({
      execSync: () => undefined,
      getFirstSync: (_sql: string, key: string) => (rows.has(key) ? { value: rows.get(key) } : null),
      runSync: (sql: string, key: string, value?: string) => {
        if (sql.startsWith('DELETE')) rows.delete(key);
        else rows.set(key, value as string);
      },
    }),
  };
});

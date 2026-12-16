const { DatabaseSync } = jest.requireActual<typeof import('node:sqlite')>('node:sqlite');
type Value = import('node:sqlite').SQLInputValue;
export const sqlite = {
  openDatabaseSync: (path: string) => {
    const db = new DatabaseSync(path === 'user.db' ? ':memory:' : path, {
      enableForeignKeyConstraints: false,
    });
    return {
      closeSync: () => db.close(),
      execSync: (sql: string) => db.exec(sql),
      getFirstSync: (sql: string, ...params: Value[]) => db.prepare(sql).get(...params) ?? null,
      getAllSync: (sql: string, ...params: Value[]) => db.prepare(sql).all(...params),
      runSync: (sql: string, ...params: Value[]) => db.prepare(sql).run(...params),
      prepareSync: (sql: string) => {
        const stmt = db.prepare(sql);
        return {
          executeSync: (params: Value[]) =>
            stmt.columns().length
              ? {
                  getFirstSync: () => stmt.get(...params) ?? null,
                  getAllSync: () => stmt.all(...params),
                }
              : stmt.run(...params),
          executeForRawResultSync: (params: Value[]) => ({
            getAllSync: () => {
              stmt.setReturnArrays(true);
              return stmt.all(...params);
            },
          }),
        };
      },
    };
  },
};

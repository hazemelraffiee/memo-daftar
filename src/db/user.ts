import { drizzle, ExpoSQLiteSession } from 'drizzle-orm/expo-sqlite';
import { SQLiteSyncDialect } from 'drizzle-orm/sqlite-core';
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import migrations from '../../drizzle/migrations.json';
import * as schema from './schema';

// initI18n reads settings before the first render, so even migration must finish synchronously.
export function initializeUserDb(client: SQLiteDatabase) {
  client.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  const dialect = new SQLiteSyncDialect();
  dialect.migrate(migrations, new ExpoSQLiteSession(client, dialect, undefined));
  return drizzle(client, { schema });
}

export type UserDb = ReturnType<typeof initializeUserDb>;
let database: UserDb | undefined;

export function getUserDb(): UserDb {
  if (!database) {
    const client = openDatabaseSync('user.db');
    try {
      database = initializeUserDb(client);
    } catch (error) {
      client.closeSync();
      throw error;
    }
  }
  return database;
}

import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

// Tiny synchronous key/value store on the `setting` table of user.db (BRIEF §7).
// Synchronous on purpose: language and direction must be known before the first render.
// P2 moves user.db to drizzle migrations; its first migration must keep this table
// (same name and columns) so settings written by P0/P1 builds survive.

export type SettingKey = 'language' | 'theme' | 'rtl_reload_guard';

let db: SQLiteDatabase | null = null;

function open(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync('user.db');
    db.execSync(
      'PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS setting (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);',
    );
  }
  return db;
}

export function getSetting(key: SettingKey): string | null {
  const row = open().getFirstSync<{ value: string }>('SELECT value FROM setting WHERE key = ?', key);
  return row?.value ?? null;
}

export function setSetting(key: SettingKey, value: string | null): void {
  if (value === null) open().runSync('DELETE FROM setting WHERE key = ?', key);
  else
    open().runSync(
      'INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
      key,
      value,
    );
}

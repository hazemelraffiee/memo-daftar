import type { SQLiteDatabase } from 'expo-sqlite';
import type { Ayah } from '@/domain/ranges';

type Slice = { gid: number; gap: string; body: string; suffix: string };
// Read only the mounted block. Keep offsets in bytes, including every original separator.
export function slices(client: SQLiteDatabase, row: Ayah) {
  const words = client.getAllSync<Slice>(
    `SELECT w.gid,
 CAST(substr(CAST(a.aya_text AS BLOB),coalesce(p.end_byte,0)+1,w.start_byte-coalesce(p.end_byte,0)) AS TEXT) AS gap,
 CAST(substr(CAST(a.aya_text AS BLOB),w.start_byte+1,w.end_byte-w.start_byte) AS TEXT) AS body,
 CASE WHEN w.gid=a.last_word THEN CAST(substr(CAST(a.aya_text AS BLOB),w.end_byte+1) AS TEXT) ELSE '' END AS suffix
 FROM ayah a JOIN word w ON w.ayah=a.gid
 LEFT JOIN word p ON p.gid=w.gid-1 AND p.ayah=w.ayah
 WHERE a.gid=? ORDER BY w.gid`,
    row.gid,
  );
  if (
    words.length !== row.endWord - row.startWord + 1 ||
    words.some((w, i) => w.gid !== row.startWord + i || !w.body)
  )
    throw new Error('Incomplete test block');
  return words;
}

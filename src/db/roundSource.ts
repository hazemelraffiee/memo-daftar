import type { SQLiteDatabase } from 'expo-sqlite';
import type { Round, Span } from '../domain/round';

export interface RoundSource {
  version: string;
  visible(round: Round): Span;
  snapshot(span: Span): string[];
}

// Use the dedicated query-only connection. SQLite substr on a BLOB counts bytes,
// so a supplementary character or a combining sequence cannot shift the slice.
export function roundSource(client: SQLiteDatabase): RoundSource {
  const version = client.getFirstSync<{ value: string }>(
    "SELECT value FROM meta WHERE key='data_version'",
  )?.value;
  if (!version) throw new Error('Missing data version');
  return {
    version,
    visible(round) {
      const row = client.getFirstSync<Span>(
        'SELECT a.first_word AS startWord, b.last_word AS endWord FROM ayah a, ayah b WHERE a.gid=? AND b.gid=?',
        round.revealedStartAyah,
        round.revealedEndAyah,
      );
      if (!row) throw new Error('Missing revealed range');
      return row;
    },
    snapshot({ startWord, endWord }) {
      const rows = client.getAllSync<{ first: number; last: number; slice: string }>(
        `SELECT f.gid AS first, l.gid AS last,
          CAST(substr(CAST(a.aya_text AS BLOB), f.start_byte+1, l.end_byte-f.start_byte) AS TEXT) AS slice
         FROM ayah a
         JOIN word f ON f.gid=max(a.first_word,?) AND f.ayah=a.gid
         JOIN word l ON l.gid=min(a.last_word,?) AND l.ayah=a.gid
         WHERE a.gid BETWEEN (SELECT ayah FROM word WHERE gid=?) AND (SELECT ayah FROM word WHERE gid=?)
         ORDER BY a.gid`,
        startWord,
        endWord,
        startWord,
        endWord,
      );
      let next = startWord;
      for (const { first, last, slice } of rows) {
        if (first !== next || last < first || !slice) throw new Error('Invalid snapshot');
        next = last + 1;
      }
      if (!rows.length || next !== endWord + 1) throw new Error('Incomplete snapshot');
      return rows.map((row) => row.slice);
    },
  };
}

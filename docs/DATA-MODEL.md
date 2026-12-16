# Data model

Two SQLite databases (PLAN R-50). All ids, invariants and formats here are part of the contract; changes need a
DECISIONS entry.

## 1. Global indexes

- **Ayah gid**: 1..6236 in Mushaf order (1:1 → 1, 2:1 → 8, 114:6 → 6236).
- **Word gid**: 1..77,429 in Mushaf order, counting reviewed ranges only (markers are excluded). Word gids are the unit of every mark.
- Gid ranges are inclusive `[start, end]` with `start ≤ end`.

## 2. `quran.db` (read-only; built in P1)

```sql
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  -- data_version ('qpc-hafs-v1-<sha8>'), schema_version, built_at, source versions (kfgqpc 'hafsData-2.0' + zip sha8,
  -- quranpedia_similar '2026-12-12', tanzil 'uthmani-1.1'), similarity_threshold
CREATE TABLE surah (
  number INTEGER PRIMARY KEY,           -- 1..114
  name_ar TEXT NOT NULL, name_simple TEXT NOT NULL,
  revelation TEXT NOT NULL,             -- 'makkah' | 'madinah'
  ayah_count INTEGER NOT NULL,
  first_ayah INTEGER NOT NULL, last_ayah INTEGER NOT NULL,
  basmala_in_header INTEGER NOT NULL    -- 0 for 1 (basmala is ayah 1:1) and 9 (no basmala)
);
CREATE TABLE ayah (
  gid INTEGER PRIMARY KEY,              -- 1..6236
  surah INTEGER NOT NULL REFERENCES surah(number),
  number INTEGER NOT NULL,              -- ayah number within the surah
  page INTEGER NOT NULL, juz INTEGER NOT NULL, hizb INTEGER NOT NULL, quarter INTEGER NOT NULL,
  sajdah INTEGER NOT NULL CHECK (sajdah IN (0,1)),
  first_word INTEGER NOT NULL, last_word INTEGER NOT NULL,
  aya_text TEXT NOT NULL,              -- entire decoded source field, including separators and marker
  end_text TEXT NOT NULL,               -- ayah-end marker text, verbatim
  UNIQUE (surah, number)
);
CREATE TABLE word (
  gid INTEGER PRIMARY KEY,              -- 1..77429
  ayah INTEGER NOT NULL REFERENCES ayah(gid),
  position INTEGER NOT NULL,            -- 1-based within the ayah
  start_byte INTEGER NOT NULL, end_byte INTEGER NOT NULL,
  text TEXT NOT NULL,                   -- exact UTF-8 slice of ayah.aya_text
  CHECK (start_byte >= 0 AND end_byte > start_byte),
  UNIQUE (ayah, position)
);
CREATE TABLE mutashabih_group (id INTEGER PRIMARY KEY, note TEXT NOT NULL);
CREATE TABLE mutashabih_group_ayah (
  group_id INTEGER NOT NULL REFERENCES mutashabih_group(id),
  ayah INTEGER NOT NULL REFERENCES ayah(gid),
  PRIMARY KEY (group_id, ayah)
);
CREATE TABLE similar_pair (a INTEGER NOT NULL, b INTEGER NOT NULL, score REAL NOT NULL,
  PRIMARY KEY (a, b), CHECK (a < b));
```

Build contract ([row validator](../scripts/data/rows.ts), synthetic only until clearance):

- Decode the pinned JSON as strict UTF-8, allowing a file BOM. Hash each decoded `aya_text` as UTF-8.
  Match a separately reviewed manifest of `{surah, number, sha256, ranges}` in gid order.
  Ranges are zero-based, half-open **byte** offsets, never JavaScript string indexes. No whitespace tokenizer.
  Retain leading bytes, internal spaces, attached symbols and waqf marks. Words can touch.
  Check the independent per-ayah counts separately. Structural checks cannot replace human review.
- Use source `id`, `sura_no`, `aya_no`, `sura_name_ar`, `jozz` and `page`. Require ordered chapter records
  (simple Arabic name, revelation, ayah count) and keyed ayah records (global quarter 1..240 and sajdah).
  Each four quarters form one hizb, eight form one juz’. Require a printed quarter sign at each non-opening quarter start and reject signs elsewhere. Reject disagreement, including the unresolved v2 conflicts in DATA-SOURCES §2. Record input versions and
  hashes including the offsets and metadata in meta. Never infer a missing flag from a default.
- Display from the intact field. Convert byte offsets to text boundaries once, then render original gaps,
  pressable ranges and the untouched suffix in order. Never append `end_text` a second time.
  Snapshot each affected ayah from its first selected start through its last selected end, keeping original
  intervening bytes. JSON framing keeps cross-ayah fragments separate without inventing delimiters.

Invariants (asserted by `quran:verify`): counts per DATA-SOURCES §2; ayah word ranges are contiguous and cover
1..77,429 exactly once; every juz'/hizb/quarter/page value starts once and in order; every code point used in `ayah.aya_text` is in the KFGQPC font cmap; rebuilding yields a byte-identical file whose hash matches the frozen
checksum committed by hand.

The app copies the asset to the SQLite directory on first launch and whenever `meta.data_version` differs from the
bundled one, then opens it read-only.

## 3. `user.db` (drizzle from P2)

```sql
CREATE TABLE setting (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);   -- exists since P0
CREATE TABLE profile (
  id TEXT PRIMARY KEY,                  -- UUIDv7
  name TEXT NOT NULL, color TEXT NOT NULL,
  created_at INTEGER NOT NULL, archived_at INTEGER
);
CREATE TABLE passage (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  start_ayah INTEGER NOT NULL, end_ayah INTEGER NOT NULL,
  created_at INTEGER NOT NULL, last_round_at INTEGER,
  UNIQUE (profile_id, start_ayah, end_ayah), CHECK (start_ayah <= end_ayah)
);
CREATE TABLE round (
  id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profile(id) ON DELETE CASCADE,
  passage_id TEXT NOT NULL REFERENCES passage(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('active','done')),
  started_at INTEGER NOT NULL, ended_at INTEGER,
  active_ms INTEGER NOT NULL DEFAULT 0,
  revealed_start_ayah INTEGER NOT NULL, revealed_end_ayah INTEGER NOT NULL,
  quran_data_version TEXT NOT NULL
);
CREATE TABLE mark (
  id TEXT PRIMARY KEY,
  round_id TEXT NOT NULL REFERENCES round(id) ON DELETE CASCADE,
  type TEXT NOT NULL,                   -- mistake type id (src/domain/mistakeTypes.ts)
  start_word INTEGER NOT NULL, end_word INTEGER NOT NULL, word_count INTEGER NOT NULL,
  text_snapshot TEXT NOT NULL,          -- JSON array of verbatim per-ayah span strings
  quran_data_version TEXT NOT NULL,
  linked_ayah INTEGER,                  -- R-42, only for type 'mutashabih'
  created_at INTEGER NOT NULL,
  UNIQUE (round_id, type, start_word, end_word), CHECK (start_word <= end_word)
);
```

Rules:

- Ids are **UUIDv7** strings (time-ordered, merge-safe for backup import). Timestamps are epoch milliseconds.
- `PRAGMA foreign_keys = ON` on every connection; `journal_mode = WAL`.
- At most one `active` round per profile (enforced in code and by a partial unique index in P2).
- `mark.quran_data_version` is per mark (PLAN A-5); the brief had it only on `round`. Both are kept: the round's value
  records what the round was started with, the mark's value is what its snapshot belongs to.
- Setting keys (P0): `language` (`ar`|`en`), `theme` (`system`|`light`|`dark`), `rtl_reload_guard`. P5 adds
  `quran_font_scale`, `hidden_types` (JSON array of ids), `tips_enabled`, `show_weak_spots_default`,
  `current_profile_id`.
- Weakness, trends and comparisons are computed with SQL + pure functions in `src/domain`; a cache table is added
  only if profiling shows the need.

### Local round recovery

Migration 0001 adds two tables with cascading foreign keys to `round.id`. A missing session
means no selection, no undo stack and no editing. This also covers pre-0001 and imported rows.

- `round_session` uses `round_id` as its primary key. It holds a write `revision`, nullable
  `selection` (JSON anchor and focus word gids), `editing` flag and `cursor` (number of applied edits).
- `round_change` uses `(round_id, position)` as its primary key. Each zero-based position stores a
  JSON `change` with before and after mark records, using null for absence. Positions from the cursor
  onward are redoable. Removed marks can remain in this history until discarded or the round is deleted.

Neither table is in the manual backup. On import, invalidate local history for any round whose
marks or metadata are replaced or merged with incoming edits.

### Migration policy

- Migrations are generated by drizzle-kit and **never edited by hand** once committed; each ships with a test that
  migrates a fixture DB from the previous version.
- The first drizzle migration uses `CREATE TABLE IF NOT EXISTS setting` so P0 installs upgrade cleanly.
- No destructive migrations without a backup-format path that preserves the data.

## 4. Backup file (`.memodaftar`, P5)

JSON (UTF-8), optionally zip-compressed (detected by magic bytes):

```json
{
  "format": "memo-daftar-backup",
  "schemaVersion": 1,
  "appVersion": "1.0.0",
  "quranDataVersion": "qpc-hafs-v1-xxxxxxxx",
  "exportedAt": 1765800000000,
  "profiles": [ { "id": "…", "name": "…", "color": "#…", "createdAt": 0, "archivedAt": null } ],
  "passages": [ … ], "rounds": [ … ], "marks": [ … ],
  "settings": { "theme": "dark", "hidden_types": "[]" }
}
```

- Field names are camelCase versions of the columns. Unknown fields are ignored on import; a higher
  `schemaVersion` than the app knows is refused with a clear message.
- Import modes: **merge** (by id; existing rows win unless the incoming row is newer by `ended_at`/`created_at`) or
  **replace** (wipe user tables, then insert), both after a preview with counts and a confirmation, in one
  transaction.
- Device-only settings (`language`, `rtl_reload_guard`) are not exported.
- Property test: export → import (replace) → export is identical.

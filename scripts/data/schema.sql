CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE surah (
  number INTEGER PRIMARY KEY,
  name_ar TEXT NOT NULL, name_simple TEXT NOT NULL,
  revelation TEXT NOT NULL,
  ayah_count INTEGER NOT NULL,
  first_ayah INTEGER NOT NULL, last_ayah INTEGER NOT NULL,
  basmala_in_header INTEGER NOT NULL
);
CREATE TABLE ayah (
  gid INTEGER PRIMARY KEY,
  surah INTEGER NOT NULL REFERENCES surah(number),
  number INTEGER NOT NULL,
  page INTEGER NOT NULL, juz INTEGER NOT NULL, hizb INTEGER NOT NULL, quarter INTEGER NOT NULL,
  sajdah INTEGER NOT NULL CHECK (sajdah IN (0,1)),
  first_word INTEGER NOT NULL, last_word INTEGER NOT NULL,
  aya_text TEXT NOT NULL,
  end_text TEXT NOT NULL,
  UNIQUE (surah, number)
);
CREATE TABLE word (
  gid INTEGER PRIMARY KEY,
  ayah INTEGER NOT NULL REFERENCES ayah(gid),
  position INTEGER NOT NULL,
  start_byte INTEGER NOT NULL, end_byte INTEGER NOT NULL,
  text TEXT NOT NULL,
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

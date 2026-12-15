# Mutashabihat (متشابهات)

How look-alike ayat are found, stored and shown (PLAN R-40…R-43, D-12). Data built in P1, UI in P4.

## 1. Two sources

|          | Curated (Quranpedia)                                                              | Computed (ours)                                                       |
| -------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| What     | Human groups of look-alike ayat, each with an Arabic note (often a mnemonic ضابط) | Ayah pairs with high word-sequence overlap                            |
| Coverage | 2,102 ayat, 1,349 groups (dump 2026-12-12)                                        | All ayat above a threshold                                            |
| Tables   | `mutashabih_group`, `mutashabih_group_ayah`                                       | `similar_pair(a, b, score)`                                           |
| License  | Quranpedia dump license: credit link + version when republished (DATA-SOURCES §3) | None (derived)                                                        |
| Used for | Markers (R-40), tips (R-41), first auto-link choices (R-42)                       | Differing-word highlights; auto-link for ayat without a curated group |

## 2. Curated groups (build, P1)

1. Read `similar.json` (shape in DATA-SOURCES §3). For every entry of every ayah, the group key is
   `(normalized note text, sorted set of ayah ids incl. the ayah itself)`.
2. Map each `info.id` to our ayah gid and **check** that `surah_id`/`number` agree with our `ayah` table; any
   mismatch fails the build.
3. Strip HTML from notes (keep line breaks as `\n`, decode entities, collapse runs of spaces). Notes quoting ayat in
   simple script stay as plain text — displayed in the UI font only (PLAN A-4).
4. Drop images, youtube and website fields.
5. `mutashabih:verify` asserts the measured counts (2,102 / 4,307 / 1,349) for the pinned version, and that every
   group has ≥ 1 ayah and a non-empty note. Group sizes of 1 exist in the source; they are kept (the note still
   helps) but get no "differing words" view.

## 3. Computed similarity (build, P1)

1. **Skeleton tokens** (comparison only, never displayed): per word, remove harakat, Quranic annotation marks
   (U+0610–U+061A, U+064B–U+065F, U+0670, U+06D6–U+06ED), tatweel; unify alef forms (ٱ أ إ آ ٰ → ا), ya/alef maqsura
   (ى → ي), ta marbuta (ة → ه), hamza carriers. Words that contain spaces stay one token.
2. Index word 3-grams of skeleton tokens → ayah gids. Candidate pairs share ≥ 1 trigram (pairs of very short ayat,
   < 4 tokens, use 2-grams).
3. Score = `LCS(a, b) / max(len a, len b)` on skeleton tokens. Keep pairs with score ≥ **T** (initial T = 0.6; tuned
   in P1 by checking recall against curated groups and a sample review; the final value is recorded in
   `meta.similarity_threshold` and in DECISIONS).
4. Store `similar_pair(a < b, score)`. Pairs that are adjacent repetitions inside one surah (e.g. refrains such as
   Ar-Rahman's «فَبِأَيِّ ءَالَآءِ رَبِّكُمَا تُكَذِّبَانِ») are kept; the UI groups them.

## 4. Word diff (runtime)

For two ayat, compute LCS on skeleton tokens (≤ ~130 words per ayah, so O(n·m) is instant) and mark the
original words of each ayah that are not in the LCS. Displayed words are always the original text (A-1); only the
highlight uses the skeleton. Pure function in `src/domain/diff.ts` (P2), property-tested: diff(a, a) is empty;
symmetry of the LCS length; highlighted + common = all words.

## 5. UI behaviour (P4)

- **Listener marker (R-40):** ayat in any curated group show a small marker after the ayah end. Tap → bottom sheet:
  the group note (UI font; "from Quranpedia"; "(Arabic)" label in the English UI) and the look-alike ayat with
  differing words highlighted. The sheet never blocks marking and closes on any outside tap.
- **Pre-round tips (R-41):** before the round, list the passage's ayat that have curated groups, ordered by
  position, each with note + diff against its closest look-alike. Skip button; a setting turns tips off.
- **Auto-link (R-42):** when a `mutashabih` mark is added, a compact chooser lists the ayah's curated look-alikes,
  then computed ones by score (max 5), plus "Skip". The choice sets `mark.linked_ayah`; undo removes the mark and the
  link together. Review shows both ayat side by side with the diff.
- **v2 drills:** prioritize pairs the reciter actually confused (`mark.linked_ayah`), then curated groups touching
  weak spots.

## 6. Credits

The About screen and README carry: "Mutashabihat data: Quranpedia.net (https://quranpedia.net), dump version
2026-12-12." Notes are community-written; quality varies — tips can be turned off.

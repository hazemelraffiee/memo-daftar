# Data sources, licenses and attribution

The app stays offline. **P1** indicates planned or evaluated inputs, not permission to publish.
Third-party material retains its own terms. See the [owner decisions](DECISIONS.md) and the scope below.
No source bytes, excerpts or derived data accompany this review.

## 1. Fonts

### KFGQPC HAFS Uthmanic Script v2.2 (Quran text) — in repo

- File: `assets/fonts/kfgqpc/UthmanicHafs_V22.ttf`
- Source: `https://static-cdn.tarteel.ai/qul/fonts/UthmanicHafs_V22.ttf` (QUL mirror of the KFGQPC font);
  publisher: King Fahd Glorious Quran Printing Complex, `https://fonts.qurancomplex.gov.sa/`
- Fetched 2026-12-15 · 297,700 bytes · sha256 `aa68bffce289b4c0ebac68e90502eb69e42356abcd1603cb2b8e99c2c723f145`
  · font version 2.2 · cmap 608 code points (includes U+0661 and the ayah-end U+06DD)
- License: KFGQPC EULA embedded in the font (name ID 13), reproduced verbatim in
  `assets/fonts/kfgqpc/LICENSE.txt`. Free of cost to use, copy and distribute; must not be sold, modified, altered,
  translated or reverse engineered. **We ship it byte-for-byte** (checked by `pnpm fonts:verify`), never subset it,
  and the app is free (D-02). Not covered by the repo's MIT license.
- Attribution (About screen, README): "Quran font: KFGQPC HAFS Uthmanic Script, © King Fahd Glorious Quran
  Printing Complex."

### IBM Plex Sans Arabic (UI) — in repo

- Files: `assets/fonts/ibm-plex-sans-arabic/IBMPlexSansArabic-{Regular,Medium,SemiBold,Bold}.ttf`
- Source: npm `@expo-google-fonts/ibm-plex-sans-arabic@0.4.2` (Google Fonts build v15, font version 1.101);
  upstream `https://github.com/IBM/plex`
- sha256 in `assets/fonts/SHA256SUMS`
- License: SIL Open Font License 1.1, `assets/fonts/ibm-plex-sans-arabic/OFL.txt`. Covers Latin as well (1,032 code
  points incl. A–Z, a–z), so no separate Latin UI font is shipped.

## 2. Quran text (P1)

Primary source changed on 2026-12-15 from the quran.com API to KFGQPC's own data (DECISIONS P0-28).

### KFGQPC `hafsData_v2-0` — D-15 target, publication blocked

- Publisher: King Fahd Glorious Quran Printing Complex, the same publisher and encoding as the Quran font.
  `UthmanicHafs_v2-0.zip`, mirror `https://cdn.quran.ws/KFGQPC/resources/quran-dev/uthmanic-hafs/UthmanicHafs_v2-0.zip`
  (mirror used after the official download failed). Seen 2026-12-15: zip sha256
  `a7b0e5591945712ec5e4d6142938ae4d1e9b49bdc89dff06222789bfebdfd72c`, data version 2.0 (2022-09-07, update 13.0).
- Contents: `hafsData_v2-0.{json,csv,txt,xml,sql,html,xlsx}`, one row per ayah (6,236): `jozz`, `page`, `sura_no`,
  `sura_name_ar`, `line_start`, `line_end`, `aya_no`, `aya_text` (body, usually U+00A0, then the
  ayah-end glyph U+FC00 + n − 1), `aya_text_emlaey` (simplified spelling, search only). Also the v2.0 font (cmap
  identical to our v2.2) and a Word/PDF Mushaf.
- Checked 2026-12-15: every code point of every `aya_text` is in the v2.2 font's cmap (the font lacks U+0622, which
  the data never uses); ayah-end glyphs go up to U+FD1D (2:286).
- **Rights review, 2026-12-15.** The [Complex’s developer section](https://qurancomplex.gov.sa/#apps)
  describes software use and lists JSON and SQL. The archive's `read.me` is a changelog.
  Neither establishes the permission needed for public Git and forks, offline redistribution as SQLite,
  offsets and similarity processing, mark snapshots in backups, excerpts or screenshots. Hold all of these.
  Seek written coverage for each use and required notices from the Complex. Credit the Complex and version
  if cleared. The mirror and §1 font EULA confer no demonstrated data rights.
- **Publisher scope, 2026-12-16.** The Complex’s [usage rights](https://qurancomplex.gov.sa/mushaf-printing)
  allow free software use of the listed Illustrator vectors. They do not identify the developer JSON.
  The [Hafs font catalogue](https://qurancomplex.gov.sa/fonts/hafs) lists ZIPs for 3.0, 2.2 and 0.13.
  None of their published SHA-256 values matches the target ZIP. A HEAD request to the
  [legacy URL](https://download.qurancomplex.gov.sa/resources_dev/UthmanicHafs_v2-0.zip) redirected
  to a 404. Request an authoritative package identifier and terms. Ask separately about byte offsets,
  rendering exact word spans and storing extracted substrings. Permission for one need not cover the others.
  QUL marks both [ayah](https://qul.tarteel.ai/resources/quran-script/qpc-hafs-script-ayah-by-ayah)
  and [word](https://qul.tarteel.ai/resources/quran-script/kfgqpc-hafs-script-word-by-word) licences unconfirmed.
- Rechecked the zip hash on 2026-12-15. Extracted `hafsData_v2-0.json` SHA-256
  `d2960b3217962e7e4252abdcece67bea3d6b48271e4cd3af45bbbb2dd5c872ca`.
  **Separator exception** to the usual layout above: 6,235 rows have U+00A0 immediately before the marker,
  but 2:286 has U+0020. All 6,236 final code points agree with the documented numbering.
  Preserve separators and markers in place. Never use the formula to render them.

### quran.com API v4 — not used

- The [Quran Foundation developer terms](https://api-docs.quran.foundation/legal/developer-terms/) (last updated
  2026-11-20) count API content in a public source repository as redistribution and do not permit it. They also limit
  stored copies to one week unless kept fresh through Content Sync, which does not authorize a prepackaged database.
  That rules it out for a public repo and an offline bundled `quran.db`. The unauthenticated v4 endpoints are
  deprecated since 2026-12-01.
- The P0 spike measured a local, gitignored juz' 1 fixture from `/verses/by_juz/1` (`scripts/spike/fetch-fixture.mjs`,
  2026-12-15); it was never committed or pushed, and is deleted after the spike. A fresh clone gets a synthetic
  stand-in (`scripts/spike/ensure-fixture.mjs`, run on postinstall).
- Byte comparison for juz' 1: `text_qpc_hafs` differs from KFGQPC `aya_text` in 8 of 148 ayat, all in the order of
  shadda and its vowel (quran.com fatha + shadda, KFGQPC shadda + fatha). So "KFGQPC text via quran.com" was not
  byte-identical to KFGQPC; another reason to take KFGQPC directly.

### Tanzil Uthmani v1.1 — cross-check only (P1)

- [Publisher download](https://tanzil.net/download/) on 2026-12-15, XML, `quranType=uthmani`,
  `marks=true&sajdah=true&rub=true`, no extended options. 1,529,912 bytes, SHA-256
  `33f4113df84c1bab0ee2eb69616139fda619bdd56fc163a72532daaf0431bf57`.
- [Text license](https://tanzil.net/docs/Text_License) and embedded notice identify CC BY 3.0 and explicitly
  require unchanged text. Verbatim raw redistribution and app use are described. Keep the entire downloaded
  copyright block with copies and reproduce it in derived or substantial files, identify Tanzil Project and
  link [Tanzil](https://tanzil.net/) for updates. No inference of permission to rewrite, normalize, combine
  markers, distribute skeletons or publish standalone excerpts, screenshots or snapshot exports without
  resolving those conditions. Hazem authorized accepting the terms for **local comparison only**.
- [Encoding notes](https://tanzil.net/docs/Uthmani) distinguish standard tanween from the font-specific
  extended option. All tested verse characters have cmap entries, but only 78 of 6,236 bodies match.
  No KFGQPC terminal glyphs or U+06DD. XML indexes cannot supply verbatim display markers (A-2).

### Quranpedia Hafs, separate from the notes in §3

- [Mushaf 1](https://quranpedia.net/dumps/mushafs-1.json.gz), identified in the file as Hafs from Asim,
  dump 2026-12-12, 414,978 bytes, SHA-256
  `c2918860b6e892a432b3c63b512fc606266b96ace356e1fa49f7519cc5049ece` matches the manifest.
  Exclude the separate index. Its download was 3,674 bytes against 3,673 expected and failed SHA-256.
- §3 terms cover the publisher’s own data, including app use and credited dataset redistribution.
  No blanket clearance for third-party fields, alterations, standalone excerpts or screenshots.
  Treat exported data as republication. **No owner approval for this input or its metadata.**
- All 6,236 separate markers and page numbers match KFGQPC. The file lacks the original contiguous
  separator sequence. 3,582 bodies differ, and 3,518 contain at least one of U+08F0–U+08F2 outside
  the pinned cmap. Juz’ 4 and 11 begin at 3:93 and 9:93 versus KFGQPC 3:92 and 9:94.

### Contract review · 2026-12-15

For each alternative, checked all surah/ayah keys in sequence against the JSON, compared decoded text
without normalization to the KFGQPC body (exclude only its final separator and marker for this comparison),
and tested character membership against the unmodified v2.2 font via `fc-query`. Coverage cannot prove shaping.

- **D-15, A-1…A-3** stay unchanged. Only the target provides the required original bytes and markers
  together with complete cmap coverage. Neither substitute qualifies. Never patch text or the font.
- **A-4, A-5** apply regardless of source. Use UI fonts for notes. Version every mark and preserve its
  exact snapshot. Even a backup excluding the shipped database may contain text (R-51/52).
- **A-6** remains open for all candidates. Each has 114 surahs and 6,236 ayat. None of these comparisons
  establishes reviewed word boundaries, 77,429 words or a reproducible database checksum. Test synthetic
  inputs until cleared. Check metadata rights independently. Combined outputs need every input approved.

### Counts to assert

114 surahs · **6,236 ayat** · **77,429 words** (A-6 target, unverified for KFGQPC offsets) · 6,236 end markers · every juz', hizb
quarter and page starts exactly once and in order.

### Boundary and metadata comparisons · 2026-12-15

**Comparison only.** Hazem kept synthetic inputs and A-6. No text, positions, metadata or derivatives from
these files approved for Git, offline distribution, backup, excerpts or screenshots. No downstream license
inferred for an offset manifest. Record rights and review exact mappings before use.

- [Quranic Arabic Corpus 0.4](https://github.com/cltk/arabic_morphology_quranic-corpus/blob/b5abd4d8fadd775f3329f34cbe10531fac71e391/quranic-corpus-morphology-0.4.txt)
  (Kais Dukes, 2011, GPL notice), SHA-256
  `a1d12923815341face765083805d2148ed2d9f5cc3f7d6665219d887675d8c46`.
  Counted distinct (surah, ayah, word) coordinates, ignoring morphology segment numbers. Positions start
  at 1 without gaps in each of 6,236 ayat. Total **77,429**, consistent with the
  [Corpus FAQ](https://corpus.quran.com/faq.jsp). This checks a counting convention independently,
  without establishing byte offsets in hafsData. The [publisher’s download terms](https://corpus.quran.com/download/)
  link [GPL v3](https://corpus.quran.com/license.jsp) but also specify unchanged file copies, source credit
  and link for app use, and notices for copies, derivatives or works using substantial portions. Resolve
  the scope for extracted positions before distributing a derived index. Comparison only.
- [Quran.ws Hafs CSV](https://github.com/quran-ws/quran-text/blob/c3b19838f0c46adc09be0b6a2c7db337052993a5/data/mushaf/hafs.csv.gz)
  (v3 edition, compressed SHA-256 `e1364d0869c146ac73d96fc00f552770e4907577dda514caa266d5587ba03b9d`).
  [CC BY 4.0 for their work](https://github.com/quran-ws/quran-text/blob/c3b19838f0c46adc09be0b6a2c7db337052993a5/LICENSE),
  third-party terms retained. **77,432** rows. Reject as an A-6 index. Comparing per-ayah totals
  with Corpus finds four extra positions (2:181, 8:6, 13:37, 37:130) and one fewer (15:7).
  Both indexes separate the disputed pair at 27:20 and 36:22.
- Synthetic cases follow the Corpus convention for testing only. Exercise one range over an internal
  U+0020 in the first four cases and two touching ranges in 15:7, 27:20 and 36:22. The v2 JSON
  has no word IDs. Never infer them by splitting whitespace or adjust counts to fit.
  Preserve the 2:6 leading space, U+06DE with its NBSP, attached U+06E9 and waqf marks U+06D6–U+06DC.
  1:1 counts as words. Header basmalas outside surahs 1 and 9 do not.
- [Tanzil metadata](https://tanzil.net/docs/Quran_Metadata)
  [XML v1.0](https://tanzil.net/res/text/metadata/quran-data.xml), SHA-256
  `8867c1d88191472adec9db694b3cd9f135b1a2ef580574d32cf888dcb22c5c7a`.
  © 2008–2009 Tanzil.info, root declares `cc-by` without a version. Resolve version and notices separately
  from the text license. Candidate fields are Arabic name, Meccan/Medinan type, 240 quarter starts
  (four per hizb) and 15 sajdah references. All 15 match U+06E9. Of 199 visible U+06DE starts,
  198 match, with 15:49 versus XML 15:50. Another 41 XML starts are chapter openings without that sign.
  XML quarters 25 and 81 follow XML juz’ 4 and 11 at 3:93 and 9:93. The v2 text itself has U+06DE at
  those same two XML starts, **not** at its own `jozz` starts. The current quarter/juz’ check and
  printed-sign check cannot both pass for this edition. **Block real builds pending owner review.**
  Follow KFGQPC `jozz` (3:92 and 9:94) and `page` (25 of 604 page starts differ from XML).
  Require a separately cleared and reconciled table. Do not silently relocate quarters.
- [quran-meta’s provenance](https://github.com/quran-center/quran-meta/blob/a7b9fd09792aa290b8c706c1310ff5a02c528842/README.md#data-sources-and-verification)
  identifies Quranpedia dumps as the source of its generated lists. KFGQPC and Tanzil are cross-checks.
  Do not count those lists as independent corroboration of Quranpedia or rely on the library’s MIT
  licence to clear upstream data.

## 3. Curated mutashabihat: Quranpedia `similar.json` (P1)

- Publisher: Quranpedia (الموسوعة القرآنية, OsoulCenter), **https://quranpedia.net**
- File: `https://quranpedia.net/dumps/similar.json.gz` (listed in `https://quranpedia.net/dumps/manifest.json`)
- **Dump version 2026-12-12** · 4,246,069 bytes · sha256
  `393e5f01166b64a7a931c7f169ceee287ee51f17ced0e4d437338d7c9f32322c`
- Measured: 2,102 ayat covered, 4,307 entries, 1,349 unique groups (note + ayah set), sizes 1–16; every entry has an
  Arabic note. `info.id` appears to be the global ayah index (1:1 → 1, 27:30 → 3189); P1 verifies this against our
  `ayah` table and fails the build on any mismatch.
- On 2026-12-15 the compressed bytes matched the [manifest](https://quranpedia.net/dumps/manifest.json).
  [License](https://quranpedia.net/dumps/LICENSE.md) version 2026-12-12, SHA-256
  `014a94a56b94de4ecb0814bb947fba4d638fcd234874f7c9afffe2dea9f5f437`.
  In-app use is free without mandatory attribution. Downloadable republication in whole or part
  (treat Git, forks, SQLite and data exports this way) requires source link and dump version.
  Maintain current copies and verify accuracy. No warranty. Use this credit alongside any cleared
  extract, in README and About, and with any future approved exports:
  **Mutashabihat data: [Quranpedia.net](https://quranpedia.net), dump version 2026-12-12.**
- **Owner scope**: prepare only notes and numeric references for credited public Git and offline use.
  Before any push, obtain Hazem’s accuracy and final diff approval. Hold raw distribution, screenshots,
  standalone excerpts and exports. The terms do not expressly discuss screenshots or editorial rewriting.
  Limit processing to faithful plain-text formatting and grouping per [MUTASHABIHAT §2](MUTASHABIHAT.md).
- Checked all 4,307 entries. Keep `data[].surah`, `ayah`, `similar[].notes` and the reference fields
  `ayahs[].info.{id,surah_id,number}`, `ayah_ids` and `ayah_to_number` for range validation.
  32 references span multiple ayat. Verify every ID and range before settling group membership.
  Raw note plus sorted unique info IDs gives 1,349 groups before final mapping and formatting checks.
  Drop nested text, font, markers, other metadata, images (3,084 entries), YouTube (1,553) and websites.
  No morphology or syntax needed. Those have separate Corpus GPL and Treebank MIT terms respectively.
  Exclude translations, modern works and any doubtful third-party quotations pending rights review.
- Manifest removals concern books. No book imports here. The [change feed](https://quranpedia.net/api/v1/changes?since=2026-12-12)
  reported no changes or removals through 2026-12-15 18:36 UTC. It has no separate similar list,
  so also compare the dump hash directly.
- **2026-12-16, manifest and terms only.** The new manifest still lists the 2026-12-12 build and
  digest above for `similar`. Replacing the live licence’s version date with 2026-12-12 reproduced
  the pinned licence hash. The feed showed no changes or removals through 14:24 UTC. No dump was
  fetched. Keep the existing credit and scope. Check all 2,123 distinct IDs, including the 32 ranges,
  against the approved ayah table before relying on the grouping counts.

### Refresh procedure

1. Read `https://quranpedia.net/dumps/manifest.json`; note the new `similar` version and the `removed_books` notice
   (concerns books, but re-check that `similar` is unaffected).
2. Before distribution, check changes with `https://quranpedia.net/api/v1/changes?since=2026-12-12`.
3. Re-check `LICENSE.md` for changes.
4. Download privately, repeat the rights and owner review, then update the hash and version here, in `src/data/sources.ts` and in README; rebuild `quran.db`; run
   `mutashabih:verify`; commit as one change ("data: Quranpedia similar <version>").

### Not used

QUL mutashabihat/similar-ayah datasets: account required and no per-resource license found. Revisit only with a
confirmed license.

## 4. Computed similarity (P1) — our own

Derived at build time from the word data (MUTASHABIHAT.md §3). Review processing and distribution rights for the underlying text before shipping any output.

## 5. Images

Hazem approved the Memo Daftar artwork in `scripts/brand/original.png`. Run
`python3 scripts/brand/make-icons.py` with Pillow to regenerate `assets/images/*`.
Expo generates the native densities during prebuild.

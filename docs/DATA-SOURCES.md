# Data sources, licenses and attribution

Every third-party file the repo or the app contains, with where it came from and under what terms. The app makes
**no network requests**: everything is fetched once at build time by a script and committed, but only after
its redistribution terms are recorded here.

Status column: **in repo** = committed now; **P1** = fetched and committed by the P1 data pipeline.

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

### KFGQPC `hafsData_v2-0` — primary (P1)

- Publisher: King Fahd Glorious Quran Printing Complex, the same publisher and encoding as the Quran font.
  `UthmanicHafs_v2-0.zip`, mirror `https://cdn.quran.ws/KFGQPC/resources/quran-dev/uthmanic-hafs/UthmanicHafs_v2-0.zip`
  (the official `download.qurancomplex.gov.sa` is geo-blocked from the build server). Seen 2026-12-15: zip sha256
  `a7b0e5591945712ec5e4d6142938ae4d1e9b49bdc89dff06222789bfebdfd72c`, data version 2.0 (2022-09-07, update 13.0).
- Contents: `hafsData_v2-0.{json,csv,txt,xml,sql,html,xlsx}`, one row per ayah (6,236): `jozz`, `page`, `sura_no`,
  `sura_name_ar`, `line_start`, `line_end`, `aya_no`, `aya_text` (words separated by U+0020, then U+00A0 and the
  ayah-end glyph U+FC00 + n − 1), `aya_text_emlaey` (simplified spelling, search only). Also the v2.0 font (cmap
  identical to our v2.2) and a Word/PDF Mushaf.
- Checked 2026-12-15: every code point of every `aya_text` is in the v2.2 font's cmap (the font lacks U+0622, which
  the data never uses); ayah-end glyphs go up to U+FD1D (2:286).
- **License: not stated in the package** (the `read.me` is a changelog). P1 step 1 is to find and record the
  KFGQPC terms for this data, then ask the owner to approve committing it. Until then nothing from it is committed
  except hashes and the single sample ayah 1:2 on the Home screen.
- Words: P1 derives word boundaries from `aya_text`. That conflicts with "never split on whitespace" for the
  embedded-space cases (2:181 and the others under Gotchas), so P1 lists the exceptions explicitly, tests them, and
  records the result in DECISIONS.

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

- `https://tanzil.net/download/` (Uthmani, XML). License CC BY 3.0; keep its copyright block intact in the raw
  file. Attribution: the exact copyright block from the downloaded file
  ("Tanzil Quran Text (Uthmani, Version 1.1) … License: Creative Commons Attribution 3.0 … https://tanzil.net"), copied
  here verbatim by P1.

### Counts to assert

114 surahs · **6,236 ayat** · **77,429 words** (the usual Hafs word count; P1 confirms it from KFGQPC) · 6,236 end markers · every juz', hizb
quarter and page starts exactly once and in order.

### Gotchas (public facts; reimplemented, nothing copied)

- Words may contain a space (2:181 «بَعۡدَ مَا»), U+06DE (۞) or U+06E9: **never split on whitespace**.
- Waqf marks U+06D6–U+06DC belong to the word.
- 1:1 _is_ the basmala. Other surahs (except At-Tawbah) get the basmala in the surah header, not as words.
- Render ayah-end text verbatim.
- Known word-split differences between word datasets: 2:181, 8:6, 13:37, 37:130 (joined in some, split in
  KFGQPC) and 15:7, 27:20, 36:22 (the reverse). P1 decides per case from KFGQPC and records it.
- Juz' start differences between datasets: juz' 4 (3:92 vs 3:93), juz' 11 (9:94 vs 9:93). Follow KFGQPC's `jozz`
  column consistently. Pages agree.
- Never apply Unicode normalization to display text.

## 3. Curated mutashabihat: Quranpedia `similar.json` (P1)

- Publisher: Quranpedia (الموسوعة القرآنية, OsoulCenter), **https://quranpedia.net**
- File: `https://quranpedia.net/dumps/similar.json.gz` (listed in `https://quranpedia.net/dumps/manifest.json`)
- **Dump version 2026-12-12** · 4,246,069 bytes · sha256
  `393e5f01166b64a7a931c7f169ceee287ee51f17ced0e4d437338d7c9f32322c`
- Measured: 2,102 ayat covered, 4,307 entries, 1,349 unique groups (note + ayah set), sizes 1–16; every entry has an
  Arabic note. `info.id` appears to be the global ayah index (1:1 → 1, 27:30 → 3189); P1 verifies this against our
  `ayah` table and fails the build on any mismatch.
- License: `https://quranpedia.net/dumps/LICENSE.md` (version 2026-12-12). Free to use inside apps without
  attribution; **republishing the data as a downloadable dataset requires crediting Quranpedia.net with a link and
  the dump version.** Because this public repo commits the raw file, the credit appears in the README, here, and in
  the app's About screen (`settings:credits.creditQuranpedia`, version constant `QURANPEDIA_DUMP_VERSION` in
  `src/data/sources.ts`).
- Required credit text: **"Mutashabihat data: Quranpedia.net (https://quranpedia.net), dump version 2026-12-12."**
- Build: dedupe into `mutashabih_group` + `mutashabih_group_ayah`; strip HTML to plain text (keep line breaks); drop
  images/youtube/websites.

### Refresh procedure

1. Read `https://quranpedia.net/dumps/manifest.json`; note the new `similar` version and the `removed_books` notice
   (concerns books, but re-check that `similar` is unaffected).
2. Optionally list changes with `https://quranpedia.net/api/v1/changes?since=2026-12-12`.
3. Re-check `LICENSE.md` for changes.
4. Download, update the hash and version here, in `src/data/sources.ts` and in README; rebuild `quran.db`; run
   `mutashabih:verify`; commit as one change ("data: Quranpedia similar <version>").

### Not used

QUL mutashabihat/similar-ayah datasets: account required and no per-resource license found. Revisit only with a
confirmed license.

## 4. Computed similarity (P1) — our own

Derived at build time from the word data (MUTASHABIHAT.md §3). No third-party license involved.

## 5. Images

`assets/images/*` are placeholders generated by `scripts/brand/make-placeholder-icons.py` (the letter «د» set in IBM
Plex Sans Arabic Bold, OFL). Replaced in P6.

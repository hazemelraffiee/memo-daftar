# Memo Daftar · دفتر الحفظ — Brief and master plan

Written 2026-12-15 from an interview with Hazem (owner) plus research. This is the **input** for the project docs.
Once `docs/PLAN.md` exists it is the contract and wins where it differs from this brief; keep this file as history.

---

## 1. The idea

Someone memorizing the Quran recites from memory while another person holds the Mushaf and checks them. The
listener corrects them and also has to **remember or write down every mistake**. Afterwards the reciter wants to
see those mistakes, so the next round (تسميع) can focus on them.

Memo Daftar is the listener's notebook on a phone:

- The **reciter** picks a passage, then hands their phone to the **listener**.
- The listener follows the passage on screen, **taps the exact word or span** where a mistake happened and picks
  the mistake type.
- After the round the reciter sees the passage with their mistakes, the **weak spots** that build up across
  rounds, and the **trend** for that passage.
- **Mutashabihat** (متشابهات, look-alike ayat) data warns the listener where jumps are likely, gives the reciter
  tips before the round, and links a "jumped to a similar ayah" mistake to the ayah they probably jumped to.

Concept borrowed from `iz-stuttgart/mizan` (private; a Quran *competition* grading PWA, same owner's circle):
word-level marking on authentic KFGQPC Hafs text, span marks, mistake types, text snapshots, offline-first.
Everything about competitions (panels, scoring, supervisors, sync) is dropped.

**Code reuse rule:** mizan belongs to the IZ Stuttgart organization and this repo will be public. Do **not** copy
source files from mizan verbatim. Reimplement from the facts in §6 (data sources, counts, gotchas), which are
public knowledge. If Hazem later confirms he has the right to relicense mizan code, record that in
`docs/DECISIONS.md` first.

## 2. Decisions from the interview (D-ids are stable; carry them into docs/PLAN.md)

| ID | Decision |
|---|---|
| D-01 | **Expo + React Native**, TypeScript. **Android first**, iOS later from the same code. |
| D-02 | **Public app on the stores**, free, **no ads, no tracking, no analytics SDKs**. |
| D-03 | **Open source**, public GitHub repo `hazemelraffiee/memo-daftar`. Code license: **MIT** (default chosen by the planner; Hazem may change it before the first public push. See §13). |
| D-04 | Name: **Memo Daftar** (English/Latin), **دفتر الحفظ** (Arabic). Store titles: "Memo Daftar – Quran Hifz Notebook" / "دفتر الحفظ – تسميع ومراجعة". A web search on 2026-12-15 found no app by either name; re-check the Play Store directly before registering. |
| D-05 | **The reciter's phone** is used: the reciter hands it to the listener. History stays with the person memorizing. No accounts, no server, no sync in v1. |
| D-06 | **Multiple profiles** per phone (e.g. a parent's phone holding each child's history). |
| D-07 | **Flowing text** (ayat wrap freely, like mizan), not page-faithful Mushaf layout. Show a small page/juz' indicator for orientation. |
| D-08 | A round covers a **free ayah range** (start surah:ayah → end surah:ayah), with shortcuts: surah, page, juz', hizb, quarter (rub'). |
| D-09 | **7 fixed mistake types** (§4.4). Users can **hide** types they don't use. No renaming, adding or deleting. |
| D-10 | Marking is **one tap on the word/span + one tap on the type. Nothing extra**: no notes, no severity, no audio. |
| D-11 | After a round the reciter sees: the **marked passage**, a **weak-spots heatmap** across rounds, and the **progress trend**. (Revision suggestions were not selected for v1.) |
| D-12 | Mutashabihat in **v1**: listener warning markers, pre-round tips for the reciter, auto-linking of "similar ayah" mistakes. **v2**: practice drills. |
| D-13 | Data stays **on the device**: local SQLite. **Manual backup file** export/import. **Automatic migration to a new phone** through the OS backup (Android Auto Backup → Google Drive; iOS iCloud backup / device transfer later). |
| D-14 | UI languages at launch: **Arabic (RTL, default when the device is Arabic) and English**. Built for more languages later (all strings in message files, no literals). |
| D-15 | Riwayah: **Hafs 'an 'Asim** only. Text: **KFGQPC Hafs** (Madinah Mushaf), displayed byte-for-byte. |

## 3. Scope

**v1 (first Play Store release):** profiles; range picker; pre-round tips; listener marking screen; end-of-round
review; passage history with trend; weak-spots map; mutashabihat markers, tips and auto-link; hide mistake types;
backup export/import; Android Auto Backup; Arabic + English; light/dark theme; Quran text size setting.

**v2 and later:** mutashabihat practice drills (prioritizing ayat the reciter actually confused); iOS release;
optional revision suggestions; optional sync or sharing between phones (QR/file); more UI languages; possibly
page-faithful Mushaf view.

**Non-goals:** AI speech recognition (many apps do that: Tarteel, Tasmee, Kitabun…; this app is about a human
listener); accounts; ads; analytics; social features; audio playback of reciters.

**Market note:** the closest existing app is *Quran Academy* (iPad-only; manual word marking, colored by
memorization vs tajweed mistakes). Nobody found combines a human listener's notebook, cross-round weak spots and
mutashabihat hints. That combination is the pitch.

## 4. Functional requirements (R-ids; refine in docs/PLAN.md)

### 4.1 Profiles
- **R-01** On first launch: choose language (preselected from the device), create the first profile (name;
  color auto-assigned). Profiles can be added, renamed, recolored, archived and deleted (delete asks for
  confirmation and says how many rounds will be lost).
- **R-02** One profile is "current". It is shown on Home and switched with one tap.

### 4.2 Passages and ranges
- **R-10** A **passage** = a profile + a contiguous ayah range (start ayah, end ayah, inclusive, global ayah
  indexes 1..6236). Choosing the same range again reuses the same passage, so history and trend accumulate.
- **R-11** The range picker offers: recent passages for this profile; surah; juz'; hizb; quarter; page; and
  free start/end (surah + ayah wheels). Shortcuts only fill start and end; what's stored is always two ayat.
- **R-12** Ranges may cross surah boundaries. Show the word count and an estimated duration as a hint.

### 4.3 The round
- **R-20** Start: Home → "New round" → pick range → (pre-round tips, skippable, R-41) → "Hand the phone to the
  listener" interstitial → listener screen.
- **R-21** While a round is active: the screen **stays awake** (expo-keep-awake). Every change is **written
  immediately** to SQLite, so an app kill or crash resumes the round exactly. Home shows "Continue round".
- **R-22** The listener can reveal the **previous / next ayah** beyond the range (repeatedly, within the Mushaf).
  Words there can be marked too. The round stores how far it was revealed.
- **R-23** Optional toggle on the listener screen: show **earlier weak spots** as a faint tint (default on; some
  listeners want a clean page).
- **R-24** "End round" → review screen (R-30). A round can be **resumed** from review if it was ended by mistake,
  and **edited** later (add/remove marks). Rounds can be deleted.
- **R-25** Duration is measured (start → end, minus time the app was in the background).

### 4.4 Marking
- **R-26** Tap a word → it is selected. Tap a second word → the selection becomes the span between them (same
  ayah or across ayat). Tap a mistake type in the bottom bar → one mark is recorded on that word/span.
- **R-27** A word can carry several marks of **different** types. The same type on the exact same span is not
  allowed twice (tap it again = remove).
- **R-28** Tapping a marked word lists its marks; tapping one removes it. **Undo/redo** for every add and remove.
- **R-29** Light haptic feedback on mark. Marking must feel instant (target: tap → visible mark < 100 ms on a
  mid-range Android phone).

**Mistake types** (stable string ids; never renumber or reuse an id; order = display order):

| id | Arabic | English | Notes |
|---|---|---|---|
| `forgot` | نسيان / فتح | Forgot (prompted) | Stopped; the listener had to give the word. |
| `wrong_word` | تبديل كلمة | Wrong word | Said a different word. |
| `skipped` | إسقاط | Skipped | Left words out (mark the skipped words). |
| `vowel` | خطأ في التشكيل | Vowel error | Wrong harakah. |
| `tajweed` | تجويد | Tajweed | Tajweed rule broken. |
| `hesitation` | تردد | Hesitation | Noticeable hesitation, self-recovered. |
| `mutashabih` | انتقال لآية متشابهة | Jumped to a similar ayah | Triggers auto-link (R-42). |

Each type has a fixed color **and** a fixed icon/pattern, so meaning never relies on color alone (color-blind
safe; check with a CVD simulation). Hidden types (settings) disappear from the marking bar but existing marks still
show and count.

### 4.5 Review, weak spots and trend
- **R-30** **Round review:** the passage with this round's marks (by type), counts per type, duration, and a
  comparison with the previous round of the same passage ("7 mistakes · 3 fewer than last time").
- **R-31** **Weak spots:** each word gets a weakness score from the rounds that **covered** it (not calendar time):
  newest first, `weakness = Σ_i hit_i · 0.5^(i / H)` with half-life `H = 3` covering rounds, where `hit_i = 1` if the
  word had any mark in the i-th most recent covering round. Shown as 3 tint levels (light/medium/strong) plus none.
  A word that is recited correctly again fades naturally. Constants live in one module and are unit-tested.
- **R-32** **Weak-spots map:** an overview per profile: by juz' → surah → page grid colored by weakness. Tapping
  opens that range with the word-level heatmap.
- **R-33** **Trend:** per passage, mistakes per round over time (small line/bar chart; also per type on demand),
  and the rounds list (date, duration, count). Tapping a round opens its review.

### 4.6 Mutashabihat (متشابهات)
- **R-40** **Listener markers:** ayat that belong to a curated look-alike group get a small marker at the ayah
  end. Tapping it shows the look-alike ayat with the **differing words highlighted** (computed, §6.3). It never
  blocks marking.
- **R-41** **Pre-round tips:** before a round, list the passage's ayat with look-alikes, each with its group's
  note (the curated tip, e.g. the mnemonic for الإسراء vs الكهف) and the differing words. Skippable; can be turned
  off in settings.
- **R-42** **Auto-link:** when a `mutashabih` mark is recorded, show the likely look-alikes of that ayah
  (curated first, then computed) as one-tap choices ("Which ayah did they jump to?", skippable). The choice is
  stored on the mark; the review shows both ayat side by side.
- **R-43** Curated notes are community-written Arabic text from Quranpedia: show the source ("from Quranpedia"),
  show them in the UI font (never the Quran font: its ligatures turn digit runs into ayah ornaments), and in the
  English UI label them "(Arabic)".

### 4.7 Data safety, backup, migration
- **R-50** Two SQLite databases: `quran.db` (read-only asset, shipped with the app) and `user.db` (everything
  the user creates) in the app's normal documents/data directory.
- **R-51** **Android Auto Backup** includes `user.db` (and settings) and **excludes** `quran.db` (shipped again
  with the app; also keeps us under the 25 MB quota). Implement with a config plugin that writes
  `data_extraction_rules.xml` (Android 12+) and `full_backup_content.xml` (older). Test with `adb shell bmgr`.
  Close/checkpoint the WAL before backup (or use `PRAGMA journal_mode` handling) so the backed-up file is
  consistent.
- **R-52** **Manual backup:** export a versioned `.memodaftar` file (JSON, optionally zipped; `schemaVersion`,
  app version, quran data version, all profiles/passages/rounds/marks) through the share sheet; import merges by
  id (UUIDv7) or replaces, with a preview ("3 profiles, 120 rounds") and confirmation.
- **R-53** iOS (later): documents dir is in iCloud/device-transfer backups by default; mark `quran.db` with
  "exclude from backup".

### 4.8 Settings and about
- **R-60** Language (Arabic/English; switching direction needs an app reload, which is done automatically after
  confirmation), theme (system/light/dark), Quran text size, visible mistake types, mutashabihat tips on/off,
  default "show earlier weak spots" on/off, backup/restore, profiles.
- **R-61** About: version, data versions, **credits and licenses** (KFGQPC text and font, quran.com, Tanzil,
  Quranpedia, open-source libraries), privacy statement ("no data leaves your phone unless you export it"),
  link to the GitHub repo.

## 5. Architecture and stack (pin exact versions at setup time; record them in CLAUDE.md)

- **Expo SDK**: latest stable at setup time (SDK 58 / React Native 0.88 was the newest found on 2026-12-15; verify).
  New Architecture on. **Expo Router** (file-based routes). TypeScript strict.
- **Package manager:** pnpm via corepack (`corepack enable`); for React Native add `node-linker=hoisted` in
  `.npmrc` unless the current Expo docs say otherwise. Single package (no monorepo) unless a real need appears;
  the data pipeline lives in `scripts/` and runs on Node 22.
- **Native builds:** Expo Go cannot load our native config (backup rules, fonts as assets, SQLite asset).
  Use **development builds** (`expo-dev-client`) and `expo prebuild` / `expo run:android`, or EAS local builds.
  `android/` and `ios/` are generated (Continuous Native Generation) and **gitignored**; all native changes go
  through `app.config.ts` and config plugins in `plugins/`.
- **Application id:** `io.github.hazemelraffiee.memodaftar` (a reverse-DNS name the owner controls, since no
  domain is owned; it can never change after the first Play upload).
- **Storage:** `expo-sqlite`. `user.db` via **drizzle-orm** (expo-sqlite driver) with generated migrations
  (never hand-edited); `quran.db` opened read-only from the bundled asset (copy on first launch and on data-version
  change). IDs: UUIDv7 strings.
- **State:** the round is a **pure reducer** (selection, marks, undo/redo, reveal) persisted on every change;
  React context or Zustand for app state. No server state library needed.
- **Rendering the passage:** a virtualized list of ayah blocks (`@shopify/flash-list` or FlatList), each ayah one
  `<Text>` containing one nested `<Text>` per word (press handlers) + the ayah-end marker. Words are never split
  (Arabic shaping). **Spike first (P0):** nested-Text press accuracy and performance on a long range (e.g. a full
  juz' of ~2,600 words); highlight method on Android (`textDecorationColor` is **not supported on Android**, so marks
  probably need background tints + a small type badge; decide from the spike).
- **Fonts:** Quran: **KFGQPC HAFS Uthmanic Script v2.2 TTF**
  (`https://static-cdn.tarteel.ai/qul/fonts/UthmanicHafs_V22.ttf`, 297,700 bytes; record the sha256). License:
  free to use/copy/distribute, **must not be modified**, so ship it byte-for-byte with its LICENSE text. UI:
  IBM Plex Sans Arabic + its Latin companion (OFL), via `expo-font` config plugin (embedded at build time).
- **i18n:** i18next + react-i18next + expo-localization; `messages/{ar,en}/<namespace>.json`; a parity check script
  (same keys in every language). Arabic UI numbers use Arabic-Indic digits (`Intl.NumberFormat('ar-u-nu-arab')`);
  Quran ayah numbers always come verbatim from the data.
- **RTL:** `I18nManager.allowRTL/forceRTL` driven by the chosen language, applied with a reload (expo-updates
  `reloadAsync` or `DevSettings.reload` in dev). Styles use **logical props only** (`marginStart`, `paddingEnd`,
  `start`, `end`, `borderStartWidth`…); a lint rule bans `left/right`, `marginLeft/Right`, `paddingLeft/Right`,
  `textAlign: 'left'|'right'`. Direction-bearing icons are mirrored in RTL.
- **Other libraries:** expo-keep-awake, expo-haptics, expo-file-system, expo-sharing, expo-document-picker,
  react-native-svg (charts drawn by hand; no heavy chart library), react-native-reanimated/gesture-handler only if
  needed.

## 6. Data

### 6.1 Quran text (data version `qpc-hafs-v1-<sha8>`)
Facts proven in mizan's pipeline (reimplement, don't copy):
- **Primary:** quran.com API v4, word field `text_qpc_hafs` (KFGQPC Hafs), fetched **once at build time** by a
  script and committed (trimmed) under `data/quran/raw/qurancom-v4/` with `SHA256SUMS`; the app never calls an API.
  `GET https://api.quran.com/api/v4/verses/by_chapter/{n}?words=true&word_fields=text_qpc_hafs&per_page=300&page=1`
  (n = 1..114) and `GET https://api.quran.com/api/v4/chapters?language=ar`. Keep per word: position,
  `char_type_name`, text, and per verse: verse_key, page, juz, hizb, rub_el_hizb, sajdah.
  (QUL downloads require an account; that's why quran.com is primary.)
- **Cross-checks (committed raw, compared only):** KFGQPC's own `hafsData_v2-0.json` (from `UthmanicHafs_v2-0.zip`,
  mirror `https://cdn.quran.ws/KFGQPC/resources/quran-dev/uthmanic-hafs/UthmanicHafs_v2-0.zip`; official
  `download.qurancomplex.gov.sa` is geo-blocked from this server) and **Tanzil Uthmani v1.1** XML (CC BY 3.0; keep its
  copyright block; attribution text in DATA-SOURCES).
- **Counts to assert:** 114 surahs, **6,236 ayat**, **77,429 words** (`char_type_name: "word"`), 6,236 end markers;
  every juz'/hizb quarter/page starts exactly once, in order.
- **Gotchas:** words may contain spaces (2:181 «بَعۡدَ مَا»), U+06DE (۞) or U+06E9; **never split on whitespace**.
  Waqf marks U+06D6–U+06DC are part of the word. Al-Fatiha 1:1 *is* the basmala; for other surahs the basmala is drawn
  in the surah header (not words), except At-Tawbah. Render the ayah-end text verbatim. Known word-split differences
  vs KFGQPC: 2:181, 8:6, 13:37, 37:130 (quran.com joins), 15:7, 27:20, 36:22 (quran.com splits). Known juz' start
  differences: juz' 4 (3:92 vs 3:93), juz' 11 (9:94 vs 9:93); follow quran.com consistently. Pages agree on all ayat.
  Never apply Unicode normalization to display text.
- **Output:** a build script produces `assets/data/quran.db` (SQLite): `surah`, `ayah` (global index, surah,
  number, page, juz, hizb, quarter, word range), `word` (global index 1..77,429, ayah, position, text), plus
  mutashabihat tables (§6.2, §6.3) and a `meta` table (data versions, source versions). A **frozen checksum** file
  written by hand guards against accidental data changes; a verify script recomputes everything (counts, cross-checks,
  rebuild byte-identical, font cmap covers every code point used).
- Every mark stores `quran_data_version` + `text_snapshot` so old marks stay displayable if the data ever changes.

### 6.2 Curated mutashabihat: Quranpedia `similar.json`
- Source: Quranpedia (الموسوعة القرآنية, OsoulCenter) open data dumps, `https://quranpedia.net/dumps/similar.json.gz`
  (listed in `https://quranpedia.net/dumps/manifest.json`). Version **2026-12-12**, 4,246,069 bytes, sha256
  `393e5f01166b64a7a931c7f169ceee287ee51f17ced0e4d437338d7c9f32322c`.
- Shape: `{license, schema: "/v1/ayah/{surah}/{ayah}/similar", data: [ {surah, ayah, similar: [ {notes, ayahs:[{info:{id,
  number, surah_id, text, page_number, …}, ayah_ids, …}], images, youtube, websites} ]} ]}`. Measured: 2,102 ayat
  covered, 4,307 entries, **1,349 unique groups** (group = note + set of ayah ids), group sizes 1–16, **every entry
  has an Arabic note** (often a mnemonic ضابط). `info.id` looks like the global ayah index (1:1 → 1, 27:30 → 3189);
  **verify the mapping against our ayah table** in the build and fail on any mismatch.
- Build: dedupe into `mutashabih_group(id, note)` + `mutashabih_group_ayah(group_id, ayah_gid)`; strip HTML from
  notes to plain text (keep line breaks); drop images/youtube/websites (no network in the app). Some notes quote
  ayat in simple script; display as UI text.
- **License** (`https://quranpedia.net/dumps/LICENSE.md`, version 2026-12-12): free to use inside apps, no
  attribution required; **republishing the data as a downloadable dataset requires crediting Quranpedia.net with a
  link and the dump version**. Because the repo is public and commits the raw file, credit it in DATA-SOURCES.md, in
  the repo README and in the app's About screen. Keep copies current via
  `https://quranpedia.net/api/v1/changes?since=<version>` (document a refresh procedure). The manifest's
  `removed_books` notice concerns books, not `similar`; re-check on each refresh.
- Not used: QUL's mutashabihat/similar-ayah datasets (need an account; per-resource license not found). Revisit only
  with a confirmed license.

### 6.3 Computed similarity (our own, no license issue)
At build time, compute ayah-to-ayah similarity from our word data: normalize words to a rasm skeleton (comparison
only; never displayed), index word 3-grams, score candidate pairs by longest common word subsequence relative to
length, keep pairs above a threshold (tune; record it). Store `similar_pair(a, b, score)` and, for display, the
**word-level diff** between two ayat is computed on the fly (LCS on skeleton tokens) to highlight differing words.
Used for: differing-word highlights in curated groups; auto-link suggestions (R-42) for ayat with no curated group.

## 7. User data model (`user.db`, drizzle)

```
profile(id TEXT PK uuidv7, name, color, created_at, archived_at NULL)
passage(id PK, profile_id FK, start_ayah INT, end_ayah INT, created_at, last_round_at,
        UNIQUE(profile_id, start_ayah, end_ayah))
round(id PK, profile_id FK, passage_id FK, status 'active'|'done', started_at, ended_at NULL,
      active_ms INT, revealed_start_ayah INT, revealed_end_ayah INT, quran_data_version TEXT)
mark(id PK, round_id FK ON DELETE CASCADE, type TEXT (mistake type id), start_word INT, end_word INT,
     word_count INT, text_snapshot TEXT, linked_ayah INT NULL, created_at,
     UNIQUE(round_id, type, start_word, end_word))
setting(key PK, value TEXT)  -- language, theme, quran_font_scale, hidden_types (JSON), tips_enabled, …
```
Weakness and trends are computed with SQL + pure TS functions (unit-tested); add a cache table only if profiling
shows a need. All timestamps are epoch ms. Deleting a profile cascades.

## 8. UX

- Arabic-first, RTL-correct, then English. Large tap targets (≥ 48 dp). Portrait phones first; tablets get wider
  margins. Dark mode. Respect system font scale for UI; Quran size has its own setting.
- **Listener screen:** passage on top (surah header + basmala where a surah starts; page/juz' chip); bottom
  marking bar with the visible mistake types (color + icon + short label), undo/redo, "End round". Selected word =
  strong outline; span = continuous highlight. Marks = per-type tint + small type badge (final design after the
  spike). Earlier weak spots = faint warm tint (toggle). Mutashabih marker at the ayah end.
- **Screens:** Onboarding (language, first profile) · Home (profile switcher, continue round, recent passages with
  mini trend, "New round", weak-spots map entry) · Range picker · Pre-round tips · Hand-over interstitial ·
  Listener · Round review · Passage history (trend + rounds) · Weak-spots map · Settings · Profiles · Backup/restore ·
  About/credits.
- A small design system (tokens for color, spacing, type; light/dark; mistake-type palette checked for contrast and
  color-blind distinguishability by a script).

## 9. Quality and testing

- **Static:** `tsc --noEmit`, ESLint (Expo config + physical-direction ban + no string literals in JSX outside
  message files), Prettier, i18n parity check.
- **Unit/component:** Jest (`jest-expo`) + React Native Testing Library. Pure logic gets property tests
  (fast-check): round reducer (undo/redo invariants), range math, weakness, word diff, backup round-trip.
- **Data:** `quran:verify` (§6.1) and `mutashabih:verify` run in CI and before every build.
- **E2E on Android:** **Maestro** flows on the local emulator (this server: `~/Android/sdk`, AVD `car-emu-phone`
  exists; system image android-36 google_apis; check it is a phone profile, else create a Pixel AVD). Run through
  `cw-job run --token cpu=x --token emulator=x --mem 12G`. Take screenshots in flows and **read them back** to check
  RTL, clipping and marks.
- **CI:** GitHub Actions on push/PR: install, typecheck, lint, test, data verify. (Native builds stay local/EAS.)

## 10. Build and release

- **This server:** Node 22.16, Java 17, Android SDK at `~/Android/sdk` (build-tools 36/37, platforms 37.0/37.1,
  emulator, an android-36 google_apis image). **No NDK/CMake yet**: install the versions the Expo SDK's template
  requires via `sdkmanager`. Only ~7.6 GB RAM and 4 cores: run Gradle through `cw-job` with a bounded heap
  (`org.gradle.jvmargs`), one build at a time. `pnpm` is not installed globally: use corepack.
- **Fallback:** EAS Build in the cloud (needs an Expo account: **Hazem's action**).
- **Play Store (Hazem's actions, later):** Google Play developer account ($25 one-time); Play App Signing; store
  listing ar/en; privacy policy page (GitHub Pages from `PRIVACY.md`: no data collected); Data safety form (no data
  collected or shared); content rating; target the API level Play requires at submission time; internal testing
  track first.
- Reference: `~/projects/FristRadar/scripts/build-apk.sh` builds an APK locally with `eas build --local` on this
  machine (it expects `$ANDROID_HOME/ndk`).

## 11. Roadmap (each phase ends with a handoff note in `docs/handoff/` and green gates)

| Phase | Content | Done when |
|---|---|---|
| **P0** | Infrastructure + docs (§12). Rendering spike. | §12 acceptance list passes. |
| **P1** | Quran data pipeline + `quran.db`; Quranpedia import; computed similarity; verify scripts. | Counts/cross-checks/checksum pass; `quran.db` loads in the app; size noted. |
| **P2** | `user.db` schema + migrations; round reducer; weakness/trend/range/diff logic; backup format. | Property + unit tests green, ≥ 90 % coverage on `src/domain`. |
| **P3** | Onboarding, profiles, Home, range picker, listener screen, review. | Maestro flow: create profile → round → marks → review, on the emulator, RTL and LTR screenshots checked. |
| **P4** | History/trend, weak-spots map, mutashabihat markers/tips/auto-link. | Maestro flows + screenshot review. |
| **P5** | Settings, hide types, backup export/import, Auto Backup plugin (bmgr test), a11y pass, i18n polish. | Backup round-trip and `bmgr` restore verified on the emulator. |
| **P6** | Release prep: icon and brand, store texts/screenshots, privacy page, release AAB, internal testing. | AAB built and signed; checklist in RELEASE.md done up to Hazem's account steps. |
| v2 | Drills, iOS, sync/sharing, more languages. | — |

## 12. Phase P0: what the next chat does

**Infrastructure**
1. `git init` in `~/projects/memo-daftar` (branch `main`); `.gitignore` (node_modules, android/, ios/, .expo,
   build outputs, `*.apk`, `*.aab`, keystores, `.env*`).
2. Scaffold the Expo app in place (TypeScript, Expo Router, latest stable SDK). Pin **exact** versions
   (`save-exact`). Remove template demo code.
3. Tooling: ESLint (+ the physical-direction ban), Prettier, `tsc` strict, Jest (`jest-expo`) + RNTL + fast-check,
   i18n parity script, `package.json` scripts (`typecheck`, `lint`, `test`, `gate`, `android`, `build:apk`), and a
   `pnpm gate` that runs typecheck + lint + test.
4. App skeleton: Expo Router routes for the §8 screens as placeholders; i18n with `ar`/`en`; RTL switching with
   reload; theme tokens light/dark; fonts embedded (Quran TTF byte-exact + its LICENSE, IBM Plex Sans Arabic);
   `app.config.ts` with name "Memo Daftar"/"دفتر الحفظ", the application id, `supportsRTL`.
5. Config plugin stub for Android Auto Backup rules (include `user.db`, exclude `quran.db`), wired in
   `app.config.ts` (fully tested in P5).
6. Android toolchain: install the needed NDK/CMake with `sdkmanager`; build a **debug dev-client APK** locally via
   `cw-job`; boot the emulator; install; open; take a screenshot in Arabic and in English; read them back.
   If the local build is impossible on this machine, document why and the EAS fallback.
7. **Rendering spike** (throwaway screen or `app/(dev)/spike`): a hardcoded long Arabic passage (or a small sample
   fetched once from quran.com and committed as a fixture) with ~2,600 tappable words; measure tap → highlight
   latency and scroll smoothness on the emulator; try highlight styles (background tint, badge, underline) on
   Android. Write the findings and the decision into `docs/DECISIONS.md`.
8. GitHub: create **public** repo `hazemelraffiee/memo-daftar` with `gh repo create`, add MIT `LICENSE` (unless
   Hazem chose otherwise), push `main`. GitHub Actions CI (install, typecheck, lint, test). Make sure nothing
   secret or non-redistributable is committed before the first push (see §6 licenses).

**Docs to create under `docs/`** (plus root files)
- `docs/PLAN.md`: the contract. Product, D-ids (all of §2 plus any P0 decisions), R-ids (from §4, refined),
  scope, data model, UX rules, accuracy rules, acceptance per phase. States "PLAN wins over BRIEF".
- `docs/ARCHITECTURE.md`: stack with pinned versions, folder layout, two-database design, round reducer and
  persistence, rendering approach, RTL/i18n, native config via plugins (CNG), build pipeline.
- `docs/DATA-SOURCES.md`: every source with URL, version, fetch date, size, sha256, license and attribution text;
  counts and gotchas (§6); refresh procedure for Quranpedia.
- `docs/DATA-MODEL.md`: `quran.db` and `user.db` schemas, ids, invariants, migration policy, backup file format
  (`schemaVersion`).
- `docs/UX.md`: screens, flows (text wireframes), listener-screen rules, mistake-type table with colors/icons,
  RTL rules, accessibility rules, design tokens.
- `docs/MUTASHABIHAT.md`: how curated groups, computed similarity, markers, tips and auto-link work.
- `docs/TESTING.md`: test tiers, commands, Maestro + emulator setup on this server via `cw-job`, screenshot review.
- `docs/RELEASE.md`: build variants, signing, Play Store checklist (who does what; Hazem's account steps marked),
  privacy/Data safety answers.
- `docs/ROADMAP.md`: phases P0–P6 + v2 with acceptance criteria (from §11).
- `docs/DECISIONS.md`: running log (date, decision, why), starting with the D-ids and the spike result.
- `docs/handoff/P0-infrastructure.md`: what was done, versions, how to build/run/test, open issues, next step (P1).
- Root: `README.md` (what it is, screenshots later, build steps, credits incl. **Quranpedia.net with link and dump
  version**), `CLAUDE.md` (stack, commands, conventions, gotchas; how to run heavy work with `cw-job`; the
  code-reuse rule), `AGENTS.md` (points to CLAUDE.md), `LICENSE`, `PRIVACY.md`.

**P0 acceptance**
- `pnpm gate` green; CI green on GitHub.
- A debug APK built on this server (or a documented reason + EAS fallback), installed on the emulator, opening the
  skeleton in Arabic (RTL) and English, screenshots checked.
- Spike decision recorded.
- All docs above exist, are consistent with each other and with this brief (or record where they deliberately
  differ, in DECISIONS.md).
- Repo public on GitHub with LICENSE, README credits and no secrets.

## 13. Open points for Hazem (don't block on them; defaults in brackets)
- Code license [MIT]. GPL-3.0 would force forks to stay open.
- Re-check the name on the Play Store directly before registering [Memo Daftar].
- Expo account for EAS cloud builds, and the Google Play developer account: his actions, when needed.
- Whether he has the rights to reuse mizan source code [assume no: reimplement].

## 14. Risks
- Nested-Text tapping performance and Android highlight limits (spike in P0).
- RTL switching requires a reload; make it smooth and test both directions everywhere.
- Gradle on 7.6 GB RAM; NDK/CMake not installed yet.
- Quranpedia notes are community-written: quality varies; credit the source, allow hiding tips.
- Auto Backup is best-effort (Wi-Fi, charging, Google account); the manual backup must stay obvious in the UI.

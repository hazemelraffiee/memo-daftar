# Memo Daftar · دفتر الحفظ — Plan (the contract)

Status: **v1 plan, adopted 2026-12-15 in P0.** This file is the contract for the project. It was derived from
`BRIEF.md` (the owner interview of 2026-12-15). **Where this plan and the brief differ, PLAN wins over BRIEF.**
Every deliberate difference is logged in [DECISIONS.md](DECISIONS.md). IDs (D-xx, R-xx) are stable: never renumber,
never reuse; retire an ID by marking it "withdrawn" with a DECISIONS entry.

Related docs: [ARCHITECTURE](ARCHITECTURE.md) · [DATA-SOURCES](DATA-SOURCES.md) · [DATA-MODEL](DATA-MODEL.md) ·
[UX](UX.md) · [MUTASHABIHAT](MUTASHABIHAT.md) · [TESTING](TESTING.md) · [RELEASE](RELEASE.md) ·
[ROADMAP](ROADMAP.md) · [DECISIONS](DECISIONS.md)

---

## 1. Product

Someone memorizing the Quran recites from memory while a listener holds the Mushaf. The listener corrects them and
has to remember every mistake. **Memo Daftar is the listener's notebook on the reciter's phone**: the reciter picks
a passage and hands the phone over; the listener taps the exact word or span of each mistake and picks its type;
afterwards the reciter sees the marked passage, the weak spots that accumulate across rounds (تسميع), and the trend.
Mutashabihat (متشابهات, look-alike ayat) data warns the listener where jumps are likely, gives the reciter tips before
the round, and links a "jumped to a similar ayah" mistake to the ayah they probably jumped to.

The pitch is the combination nobody else offers: a human listener's notebook + cross-round weak spots +
mutashabihat hints. No speech recognition, no accounts, no server.

## 2. Decisions (D-ids)

| ID   | Decision                                                                                                                                                                                                                                                                                                                               |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-01 | **Expo + React Native**, TypeScript strict. **Android first**, iOS later from the same code.                                                                                                                                                                                                                                           |
| D-02 | **Public app on the stores**, free, **no ads, no tracking, no analytics or crash-reporting SDKs**.                                                                                                                                                                                                                                     |
| D-03 | **Open source**, public GitHub repo `hazemelraffiee/memo-daftar`. Code license **MIT**. Third-party fonts and data keep their own licenses (see DATA-SOURCES).                                                                                                                                                                         |
| D-04 | Name **Memo Daftar** (Latin) / **دفتر الحفظ** (Arabic). Store titles "Memo Daftar – Quran Hifz Notebook" / "دفتر الحفظ – تسميع ومراجعة". Re-check the Play Store before registering.                                                                                                                                                   |
| D-05 | **The reciter's phone** is used and handed to the listener. History stays with the person memorizing. No accounts, server or sync in v1.                                                                                                                                                                                               |
| D-06 | **Multiple profiles** per phone.                                                                                                                                                                                                                                                                                                       |
| D-07 | **Flowing text** (ayat wrap freely), not page-faithful Mushaf layout. A small page/juz' chip gives orientation.                                                                                                                                                                                                                        |
| D-08 | A round covers a **free ayah range** (start surah:ayah → end surah:ayah) with shortcuts: surah, page, juz', hizb, quarter.                                                                                                                                                                                                             |
| D-09 | **7 fixed mistake types** (§5.4). Users may **hide** types; no renaming, adding or deleting.                                                                                                                                                                                                                                           |
| D-10 | Marking = **one tap on the word/span + one tap on the type.** No notes, severity or audio.                                                                                                                                                                                                                                             |
| D-11 | After a round: the **marked passage**, a **weak-spots heatmap** across rounds, and the **progress trend**. No revision suggestions in v1.                                                                                                                                                                                              |
| D-12 | Mutashabihat in **v1**: listener markers, pre-round tips, auto-link of `mutashabih` marks. **v2**: practice drills.                                                                                                                                                                                                                    |
| D-13 | Data stays **on the device** (local SQLite). **Manual backup file** export/import. **Phone migration through OS backup** (Android Auto Backup; iOS backup later).                                                                                                                                                                      |
| D-14 | UI languages: **Arabic (RTL; default on Arabic devices) and English**; all strings in message files.                                                                                                                                                                                                                                   |
| D-15 | Riwayah **Hafs 'an 'Asim** only; text **KFGQPC Hafs** (Madinah Mushaf), displayed byte-for-byte.                                                                                                                                                                                                                                       |
| D-16 | _(P0)_ Toolchain: **Expo SDK 58.1 / React Native 0.88.2 / React 19.3**, New Architecture, Expo Router; pnpm 10 via corepack; exact pins. Details and reasons in ARCHITECTURE and DECISIONS.                                                                                                                                            |
| D-17 | _(P0)_ Application id **`io.github.hazemelraffiee.memodaftar`** (never changes after the first Play upload); URL scheme `memodaftar`.                                                                                                                                                                                                  |
| D-18 | _(P0, spike)_ Passage rendering = virtualized list (**FlashList v2**) of ayah blocks, one `<Text>` per ayah with one nested pressable `<Text>` per word. Marks are drawn as **per-type background tints + a small type glyph badge** after the word; never underline (unsupported color on Android). See DECISIONS 2026-12-15 "Spike". |

## 3. Scope

**v1 (first Play Store release):** profiles; range picker; pre-round tips; listener marking screen; end-of-round
review; passage history with trend; weak-spots map; mutashabihat markers, tips and auto-link; hide mistake types;
backup export/import; Android Auto Backup; Arabic + English; light/dark theme; Quran text size setting.

**v2 and later:** mutashabihat practice drills (prioritizing ayat the reciter actually confused); iOS release;
optional revision suggestions; optional sync/sharing between phones (QR/file); more UI languages; maybe a
page-faithful Mushaf view.

**Non-goals:** speech recognition; accounts; ads; analytics; social features; reciter audio playback; any network
access at runtime (the app makes **no** network requests; links to the web open the system browser).

## 4. Accuracy rules (non-negotiable)

- **A-1** Quran text is displayed byte-for-byte from `quran.db` in the KFGQPC font. **No Unicode normalization**,
  trimming, re-joining or splitting of display text. Words are never split on whitespace (some words contain spaces).
- **A-2** Ayah-end markers and ayah numbers come verbatim from the data, never re-generated with `Intl`.
- **A-3** The KFGQPC font file ships unmodified (sha256 recorded in `assets/fonts/SHA256SUMS`, checked by
  `pnpm fonts:verify`); never subset, rename internally or re-encode it.
- **A-4** Non-Quran Arabic text (UI, curated mutashabihat notes) is never rendered in the Quran font (its ligatures
  turn digit runs into ayah ornaments).
- **A-5** Every mark stores `quran_data_version` and a `text_snapshot`, so old marks stay displayable if the data
  ever changes.
- **A-6** Data build is reproducible and guarded by a hand-written frozen checksum; counts are asserted
  (114 surahs, 6,236 ayat, 77,429 words).

## 5. Functional requirements (R-ids)

### 5.1 Profiles

- **R-01** First launch: choose language (preselected from the device), create the first profile (name; color
  auto-assigned). Profiles can be added, renamed, recolored, archived and deleted (delete confirms and states how
  many rounds will be lost).
- **R-02** One profile is "current", shown on Home and switched with one tap.

### 5.2 Passages and ranges

- **R-10** A passage = profile + contiguous inclusive range of global ayah indexes (1..6236). The same range again
  reuses the same passage so history accumulates.
- **R-11** Range picker: recent passages of this profile; surah; juz'; hizb; quarter; page; free start/end (surah +
  ayah wheels). Shortcuts only fill start and end; only the two ayat are stored.
- **R-12** Ranges may cross surah boundaries. Show the word count and an estimated duration as a hint.

### 5.3 The round

- **R-20** Home → New round → choose the range (picker; an open round is resolved there) → listener screen.
  Tips (skippable, R-41) and the hand-over prompt are dismissible cards on the listener screen.
  _(Amended 2026-12-18, approved by Hazem; supersedes the P3 tips/handover screens.)_
- **R-21** During a round the screen stays awake; **every change is written to SQLite immediately**; an app kill
  resumes the round exactly. Home shows "Continue round".
- **R-22** The listener can reveal previous/next ayat beyond the range (repeatedly, within the Mushaf); words there
  can be marked; the round stores the revealed range.
- **R-23** Toggle on the listener screen: show earlier weak spots as a faint tint (default from settings, on).
- **R-24** "End round" → review. A round can be resumed from review, edited later, and deleted.
- **R-25** Duration = start → end minus background time.

### 5.4 Marking

- **R-26** Tap a word → selected. Tap a second word → span between them (within or across ayat). Tap a type → one
  mark on that word/span. Tapping the selected word again clears the selection.
- **R-27** A word can carry several marks of different types. The same type on the exact same span cannot exist
  twice: tapping it again removes it.
- **R-28** Tapping a marked word (with nothing selected) lists its marks; tapping one removes it. Undo/redo for every
  add and remove.
- **R-29** Light haptic on mark. **Tap → visible mark < 100 ms** on a mid-range Android phone.

| id           | Arabic              | English                  | Color     | Glyph |
| ------------ | ------------------- | ------------------------ | --------- | ----- |
| `forgot`     | نسيان / فتح         | Forgot (prompted)        | `#D55E00` | ●     |
| `wrong_word` | تبديل كلمة          | Wrong word               | `#0072B2` | ■     |
| `skipped`    | إسقاط               | Skipped                  | `#CC79A7` | ▲     |
| `vowel`      | خطأ في التشكيل      | Vowel error              | `#009E73` | ◆     |
| `tajweed`    | تجويد               | Tajweed                  | `#56B4E9` | ★     |
| `hesitation` | تردد                | Hesitation               | `#E69F00` | ≈     |
| `mutashabih` | انتقال لآية متشابهة | Jumped to a similar ayah | `#7A5195` | ⇄     |

Ids are stable strings; order = display order. Colors are the Okabe–Ito palette (plus purple), every type also has a
glyph so meaning never depends on color alone (single source: `src/domain/mistakeTypes.ts`). Hidden types disappear
from the marking bar; existing marks still show and count.

### 5.5 Review, weak spots, trend

- **R-30** Round review: passage with this round's marks, counts per type, duration, comparison with the previous
  round of the same passage.
- **R-31** Weakness per word over the rounds that **covered** it, newest first:
  `weakness = Σ_i hit_i · 0.5^(i / H)`, `H = 3`, `i = 0` for the newest covering round, `hit_i ∈ {0,1}`. Displayed as
  none + 3 tint levels (thresholds in one module, unit-tested; tuned in P2).
- **R-32** Weak-spots map per profile: juz' → surah → page grid colored by weakness; tap opens the word heatmap.
- **R-33** Trend per passage: mistakes per round (optionally per type), rounds list; tap opens a review.

### 5.6 Mutashabihat

- **R-40** Listener marker at the end of ayat in a curated group; tap shows look-alikes with differing words
  highlighted. Never blocks marking.
- **R-41** Pre-round tips: passage ayat with look-alikes, the curated note and differing words. Skippable; can be
  turned off.
- **R-42** Auto-link: recording a `mutashabih` mark offers likely look-alikes (curated first, then computed) as
  one-tap choices; the choice is stored on the mark (`linked_ayah`); review shows both ayat.
- **R-43** Curated notes: credited "from Quranpedia", UI font only (A-4), labelled "(Arabic)" in the English UI.

### 5.7 Data safety, backup, migration

- **R-50** Two databases: `quran.db` (read-only, shipped asset) and `user.db` (everything the user creates, plus the
  `setting` table).
- **R-51** Android Auto Backup includes `user.db` and excludes `quran.db`, via the config plugin
  `plugins/withAndroidBackupRules.js` (`data_extraction_rules.xml` + `full_backup_content.xml`). WAL is checkpointed
  before backup. Verified with `adb shell bmgr` in P5.
- **R-52** Manual backup: versioned `.memodaftar` file (JSON, optionally zipped) shared through the share sheet;
  import merges by UUIDv7 id or replaces, with preview and confirmation.
- **R-53** iOS (later): exclude `quran.db` from backup.

### 5.8 Settings and about

- **R-60** Language (switching asks for confirmation, then reloads the app), theme (system/light/dark), Quran text
  size, visible mistake types, mutashabihat tips on/off, default "show earlier weak spots", backup/restore, profiles.
- **R-61** About: version, data versions, credits and licenses (KFGQPC text and font, Tanzil,
  Quranpedia.net with link and dump version, IBM Plex, open-source libraries), privacy statement, repo link.

## 6. Data model (summary; full schemas in DATA-MODEL.md)

- `quran.db` (build output of P1): `surah`, `ayah` (global index 1..6236, surah, number, page, juz, hizb, quarter,
  word range), `word` (global index 1..77,429, ayah, position, text), `mutashabih_group`, `mutashabih_group_ayah`,
  `similar_pair`, `meta`.
- `user.db` (drizzle migrations from P2): `profile`, `passage`, `round`, `mark`, `setting`. UUIDv7 text ids, epoch-ms
  timestamps, cascading deletes. The `setting` key/value table already exists from P0 and the first drizzle
  migration must adopt it unchanged.

## 7. UX rules (summary; details in UX.md)

- Arabic-first and RTL-correct; English equally complete. Logical style props only (lint-enforced).
- Tap targets ≥ 48 dp. Respect system font scale for UI; Quran size has its own setting.
- No string literals in JSX (lint-enforced); every string in `messages/{ar,en}/*.json` with parity checked.
- Arabic UI numbers use Arabic-Indic digits (`ar-u-nu-arab`); Quran numbers come from the data.
- Light/dark themes from tokens in `src/theme/tokens.ts`. Color is never the only carrier of meaning.

## 8. Acceptance per phase

See [ROADMAP.md](ROADMAP.md) for the full table. Every phase ends with green `pnpm gate`, green CI, and a handoff
note in `docs/handoff/`.

| Phase | Done when                                                                                                                                                                                                                                      |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0    | `pnpm gate` + CI green; debug APK built locally, installed on the emulator, skeleton screenshots in Arabic (RTL) and English checked; spike decision recorded; all docs exist and agree; repo public with LICENSE, README credits, no secrets. |
| P1    | Data counts/cross-checks/frozen checksum pass; `quran.db` loads in the app; size noted; Quranpedia mapping verified.                                                                                                                           |
| P2    | Property + unit tests green; ≥ 90 % line coverage on `src/domain`.                                                                                                                                                                             |
| P3    | Maestro flow profile → round → marks → review passes on the emulator; RTL and LTR screenshots checked; tap → mark < 100 ms measured on a release build.                                                                                        |
| P4    | Maestro flows for history, weak spots and mutashabihat + screenshot review.                                                                                                                                                                    |
| P5    | Backup round-trip and `bmgr` restore verified on the emulator; a11y pass.                                                                                                                                                                      |
| P6    | Signed release AAB; RELEASE.md checklist done up to the owner's account steps.                                                                                                                                                                 |

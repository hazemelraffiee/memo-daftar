# Testing

## 1. Tiers

| Tier           | Tool                                                                   | Where      | Command             |
| -------------- | ---------------------------------------------------------------------- | ---------- | ------------------- |
| Types          | `tsc --noEmit` (strict)                                                | local + CI | `pnpm typecheck`    |
| Lint           | ESLint (Expo + direction ban + no JSX literals), Prettier, i18n parity | local + CI | `pnpm lint`         |
| Assets         | Font checksums + licenses present                                      | local + CI | `pnpm fonts:verify` |
| Unit/component | Jest (`jest-expo`) + RNTL 14 + fast-check                              | local + CI | `pnpm test`         |
| Data (P1)      | `quran:verify`, `mutashabih:verify`                                    | local + CI | —                   |
| E2E (P3–P4)    | Maestro flows on the emulator                                          | local only | see below           |
| Manual/visual  | Emulator screenshots read back                                         | local only | see below           |

`pnpm gate` = typecheck → lint → fonts:verify → test. It must be green before every commit that is pushed.

## 2. Unit and property tests

- Tests live next to the code in `__tests__/` folders (`src/**`, `plugins/**`).
- `jest.setup.ts` maps the synchronous Expo calls to real SQLite via Node 22.16+ (`test/sqlite.ts`).
  Run `pnpm exec jest src/db src/settings` for fresh and P0 files, reopen, rollback, constraints and settings.
  The migration test compares the Metro bundle to the Kit journal and SQL, including their hashes.
- RNTL 14: `render()` is async — `await render(<X />)`.
- Pure logic gets **fast-check** properties (P2): round reducer (undo∘do = identity, redo after undo restores,
  no duplicate `(type, start, end)`, normalized spans), range math (shortcut → `[start, end]` within 1..6236),
  weakness (monotone in hits, bounded by `Σ 0.5^(i/H)`), word diff, backup round-trip.
- `pnpm test` enables coverage in both `pnpm gate` and CI. Jest enforces ≥ 90% lines across
  `src/domain/` as one directory, including nested and unimported production files. The overall
  report also includes other source folders. Tests, declarations, `src/dev` and `src/app` are excluded.
  Use `pnpm exec jest src/domain` for focused runs without the coverage gate.

Run `pnpm test` or focus on a directory with `pnpm exec jest src/i18n`.

### Color and accessibility (P5)

Run `pnpm colors:check` from the root after a frozen install. It needs no device or passage
database. Failures print theme, use, composited hex pair, ratio and threshold and exit nonzero.
The Jest gate runs the same audit plus math and synthetic listener regressions. For a focused run
use `pnpm exec jest --runInBand scripts/colors src/__tests__/Round.test.tsx -t 'audited|RGB|non-color|combination|original dark'`.

- Apply [WCAG relative luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance) and
  (lighter + 0.05) / (darker + 0.05) before rounding. Require **4.5:1** for all text including
  glyphs, large and muted labels and disabled copy per UX. Require **3:1** for meaningful
  [non-text controls and graphics](https://www.w3.org/TR/WCAG22/#non-text-contrast).
  Trend bars and zero lines share the stricter primary and muted text checks.
- See `scripts/colors/audit.ts` for the maintained inventory. Extend it with UI changes.
  Read the app palettes, profile swatches, mistake definitions, tint helper and press opacity.
  Composite encoded sRGB bytes over the actual opaque parent, round to bytes, then linearize.
  Group opacity blends each finished pixel with the parent. Selection replaces a mark, which
  replaces weakness. Check all 49 possible badge/tint pairs, selection, review, controls over
  surfaceAlt, heat levels over the page and comparison highlights over surfaceAlt.
- Compare all 21 type pairs for passage fills, control fills and glyph inks under
  [Machado et al. severity 1](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html)
  protanopia, deuteranopia and tritanopia matrices in linear RGB. Clip to gamut and encode
  back to sRGB. Euclidean distances below 25 on RGB byte axes flag close colors for review
  (roughly a tenth of one channel’s range). This heuristic has no perceptual pass threshold.
  The report gives counts and closest pairs. Individual vision, severity, displays, glyph
  shape, native blending and antialiasing can change the result.
- Decorative dividers, gold accents and profile stripes have no required meaning. Faint
  tints alone cannot establish state. Check redundant cues and unresolved gaps in the
  [P54b checklist](handoff/P54a.md). Native dialogs, headers, system pickers and the
  developer-only rendering experiment need separate visual inspection.

## 3. Android emulator

Use the [Android setup](../CONTRIBUTING.md#android) with one disposable AVD. Run
`pnpm build:apk debug x86_64` for an x86_64 emulator, install the APK, reverse port 8081 and run
`pnpm start`. Open the dev client and connect to `http://127.0.0.1:8081`.

1. On first launch check the language selector, “Who is memorizing?” and the lock note.
   Open About backups before creating a reciter. Check the Android backup disclosure,
   cancel the file picker and return. Enter a name, choose a colour and tap Start.
2. On Home tap the reciter pill. Add a second reciter, then switch back from the pill sheet.
   Check the current name and separate round counts. Open Manage reciters from that sheet.
3. Open Settings with the gear on Home. Check About and the offline licenses, then switch
   to Arabic and confirm the restart. Check Home, Settings and About in RTL. Select dark
   mode, switch back to English and check that the theme persists.
4. With synthetic data, choose New round, select a passage and tap Start. Listening opens
   directly. Dismiss the hand-over card and skip tips if present. Neither has a separate
   screen. Use the overflow menu for earlier weak spots and individual words. End the
   round and find Resume round in Review’s overflow menu.

For local regression timing use `EXPO_PUBLIC_SHOW_DEV=1 pnpm build:apk release x86_64` with bundled
JS. Emulator timings cannot close R-29. Use release builds for shareable captures and exclude
uncleared material. A synthetic fixture cannot establish accuracy.

### Optional automation

Prefer the manual steps above on a personal workstation. The Bash helpers assume Python 3, curl,
an English phone AVD and a single emulator. **They clear app data and change emulator settings.**
Use only a disposable test AVD. Set `ANDROID_HOME` explicitly (the helpers default to `~/Android/sdk`).
`scripts/emu/session.sh` uses an existing emulator or boots `AVD` (default `car-emu-phone`).
`lib.sh` targets `EMU_SERIAL` (default `emulator-5554`) and saves captures under `SHOTS`
(default `artifacts/screens`). With Metro running, use your own AVD name and port:

```bash
version=$(node -p "require('./package.json').version")
AVD=My_Test_AVD METRO_PORT=8081 bash scripts/emu/session.sh scripts/emu/steps-skeleton.sh \
  "artifacts/memo-daftar-debug-$version-x86_64.apk"
```

Shared-host scheduling and exclusive emulator rules in [CLAUDE.md](../CLAUDE.md) apply on the
maintainer’s server only. Historical machine settings such as P0-23 are not contributor prerequisites.

### Screenshot review

Screenshots are not "taken" until they are **read back** and checked: direction (RTL in Arabic: back arrow, text
alignment, list order), clipping, font (Quran text in the KFGQPC font with ayah ornaments; UI in Plex), digits
(Arabic-Indic in the Arabic UI), dark/light. Record what was checked in the phase handoff.

## 4. Maestro (P3)

Use Java 17 and the [official CLI installer](https://get.maestro.mobile.dev) locally.
The tested CLI is 2.14.0. No account or cloud run is needed.

```bash
installer=$(mktemp)
curl -fsSL https://get.maestro.mobile.dev -o "$installer"
# Inspect the installer before running it. It adds ~/.maestro/bin to your shell path.
MAESTRO_VERSION=2.14.0 bash "$installer"
export PATH="$HOME/.maestro/bin:$ANDROID_HOME/platform-tools:$PATH"
export MAESTRO_CLI_NO_ANALYTICS=1
maestro --version
maestro check-syntax .maestro/*.yaml .maestro/steps/*.yaml
```

Use the [synthetic release build](#android-synthetic-smoke-test) below. **All flows erase app
data.** Use a disposable English Android phone emulator with 1080×2400 pixels, density 420,
the default navigation insets and 1.5× font scale for the [P4 audit](handoff/P4.md).
The original P3 baseline used 1.0×. Disconnect other devices. From the repo root:

```bash
version=$(node -p "require('./package.json').version")
AVD=My_Test_AVD SHOTS=artifacts/p3 bash scripts/emu/session.sh scripts/emu/steps-maestro.sh \
  "artifacts/memo-daftar-release-$version-x86_64.apk"
```

For an already installed build on a running disposable AVD, run
`maestro test --test-output-dir artifacts/p3/maestro .maestro/`. Inspect the screenshots locally.
Run one top-level YAML file to isolate a failure. The files under `steps/` are shared subflows.

- `profiles.yaml` confirms the language reload keeps the draft, then checks Arabic profile
  creation, last-profile protection, editing, switching, restart, archive, restore and deletion.
- `p3.yaml` creates a profile, records an English light round and repeats the passage in Arabic
  dark mode. Both runs stop and relaunch the process with a selected mark, check Continue,
  remove and replay a mark, edit without advancing duration and resume. Check the cross-block
  span, earlier tints, comparison and the surviving review after deletion.
- The two P3 flows exercise the five shortcuts, reversed range, cross-surah preview, editing and cancel.
  Android exposes a block as one text node. Taps at 95% across and 25% down each
  block target synthetic words 14 and 27. Recalibrate if the number of wrapped lines changes.
  Keep the exact removal ID and span length assertions. These taps do not test TalkBack navigation.

### Passage history (P4)

Run `maestro test --test-output-dir artifacts/history .maestro/history.yaml` on the same
disposable synthetic build. Inspect the English light and Arabic dark captures. The first
round has one mistake and the next has zero. Check the chronological points against the
newest-first list, profile switching, Back during editing, Done, undo and redo across opens, deletion down
to an empty history and removal from Home. The point tap uses the P3 geometry above.
The SQLite-backed Round suite also exercises profile isolation, missing data, pagination
and resume through history. Screen reader sign-off remains in P5.

### Passage preferences (P5)

Run `.maestro/preferences.yaml` on the synthetic build. Inspect the English light 75% and
Arabic dark 150% comparisons and listener captures at 1.5× system scale. Check the hidden
Forgot action, earlier weak spots off, the saved profile and skipping disabled tips after
restart. The Round screen tests also exercise 200%, existing hidden marks and the last
visible action. With both developer flags unset, check that the APK contains no database,
create a profile, restart, and verify Settings offers language, theme, profiles and About.
Check the APK with `aapt dump badging` for the default and Arabic application labels.

### Weak spots (P4)

Run `maestro test --test-output-dir artifacts/weak .maestro/weak-spots.yaml` on the same
synthetic build. Check the empty profile, then follow the first juz’, surah and page.
The first mark and a revealed span overlap at word 14. It must stay medium, as must
word 27 at the start of the next ayah. Word 28 is clear. Check that Back returns one
level at a time, the second profile is empty and the Arabic dark grid mirrors English
light with localized digits and labels. Keep all ten captures local. The Round suite
also checks the split page, decay, deletion, invalid paths and ordinary builds.

### Synthetic mutashabihat (P4)

Run `maestro test --test-output-dir artifacts/similar .maestro/similar.yaml` on the same
disposable build. In English light and Arabic dark check the fictional note on synthetic 1:3,
the first word of each column against 1:4, and the unchanged end markers. Check that the
weak-spot switch dismisses the sheet, skipping keeps one mark and one undo removes a linked
mark. Redo and finish to inspect the saved comparison. Turning tips off must survive restart.
Use Back from Listening to check Home, then Continue. Back from a note must leave the
listener open. Select a word, open the note and mark directly. Restart after review and reopen
the linked attempt from history. Restore tips and choose synthetic juz’ 13. Block 1512 has
only a fictional note. Its chooser must report no comparison and Back must preserve the mark.

All computed pairs in the frozen preview already share a group. Run
`pnpm exec jest --runInBand src/__tests__/Round.test.tsx` to check a computed-only choice
through saved review in both languages, ties, multiple groups, exact separators and reverse
spans. Keep screenshots local.

## 5. Backup (P5)

Run `bash scripts/emu/auto-backup.sh path/to/synthetic-release.apk` with the
[synthetic build](#android-synthetic-smoke-test), Maestro, Python 3, flock, Android command-line tools
and the Android 36 Google APIs x86_64 image (rootable, no Play Store). Disconnect other devices
first. The script creates a temporary Pixel 7 AVD and removes it after shutdown. It requires the
local transport before enabling backup and disables automatic restore before installing the app.
Never run individual steps against a personal installation.

On a cold image, Android may report boot completion before the launcher appears or
the local transport registers. In the disposable session, wait for an awake launcher
and for `bmgr list transports` to include `com.android.localtransport/.LocalTransport`
before selecting it. Stop if that exact transport is not starred after selection.
After restore, wait for ADB and confirm the same AVD name before inspecting the
directory. An archive alone cannot establish that the restored file is usable.

Maestro creates Mira, switches from English light to Arabic dark and marks word 14. The test
copies the stopped app's main file and WAL, requests `bmgr backupnow`, reads the local transport
archive, uninstalls, reinstalls and explicitly restores set 1 for this package. Before launching,
it checks that only `user.db` returned. The Python check requires a mark visible only with the WAL,
compares all rows and checks integrity, foreign keys and archive bytes. Maestro then reopens the
active round and checks the mark and switch. The fresh asset must match the pinned synthetic hash.
Keep the databases, archive and screenshots under ignored `artifacts/auto-backup.*` local.

## P1 data tooling

From the repository root, run `pnpm quran:build`, then `pnpm quran:verify` and `pnpm mutashabih:verify`.
Only generated test data goes into `artifacts/synthetic/quran.db`. Never present it as Quran text.
The build uses a fresh in-memory SQLite database, fixed schema and insertion order, source date,
input hashes and explicit synthetic version. Each verifier opens existing bytes and compares ordered
rows to regenerated expectations. Quran checks include the intact source, byte slices, marker,
independent count input, chapter and navigation checks, pinned font and cmap. Synthetic counts test
the interface only. Mutashabihat checks include every mapped address, group, membership and LCS score.
Run `pnpm exec tsx scripts/data/corruption.ts` to exercise failures in memory.

For authorized local review only, `pnpm mutashabih:private` checks the pinned compressed dump under
`artifacts/rights/` and writes credited plain notes and numeric references there. Keep both files
private. The command checks internal identity, range continuity and heading membership. It cannot
establish final accuracy. Never compare the candidate to artificial chapter lengths. A cleared table
must pass `mapGroups` before any real import. See [source restrictions](DATA-SOURCES.md#3-curated-mutashabihat-quranpedia-similarjson-p1).

### Frozen synthetic database

Both verifiers compare the file with the hand-entered SHA-256 in
[`synthetic.json`](../scripts/data/synthetic.json). The Quran verifier also builds again in memory
and compares every byte. The corruption script changes SQLite's user version without changing rows
to exercise the digest check. For a proposed revision, save the first build separately, repeat
the build, compare with `cmp` and independently inspect both hashes, provenance and changed rows.
Never regenerate the pin as a build step. Obtain Hazem’s review before publishing any change.

### Android synthetic smoke test

After building and verifying the database, run
`EXPO_PUBLIC_SHOW_DEV=1 EXPO_PUBLIC_SYNTHETIC_DB=1 pnpm build:apk release x86_64`.
These flags are for local testing only. Check that the spike fixture came from
`scripts/spike/ensure-fixture.mjs`. Use the disposable English emulator described above.

```bash
version=$(node -p "require('./package.json').version")
bash scripts/emu/session.sh scripts/emu/steps-data.sh \
  "artifacts/memo-daftar-release-$version-x86_64.apk"
```

The script checks the developer counts in Settings after reciter creation and after a process restart,
then runs the P0 rendering probe with its separate synthetic workload. Inspect the screenshots
and compare timings with the P0 table in DECISIONS. No data from the private review is needed.

### Synthetic round

Run the three synthetic build and verification commands above. Start a fresh Metro process with
`EXPO_PUBLIC_SYNTHETIC_DB=1 pnpm start` for the local debug client. Release probes additionally
require `EXPO_PUBLIC_SHOW_DEV=1`. Restart Metro without flags to check ordinary operation.

Create a reciter and open New round from Home. Check each shortcut, change the start to
a later surah than the end and verify that Start is disabled. Choose a valid
cross-surah range and check both endpoints in the picker summary. Return Home and check that
the round count has not changed. Repeat in Arabic dark mode and compare the digits and field order.
`pnpm exec jest src/__tests__/Picker.test.tsx` includes seeded recents for two profiles.

Use `pnpm exec jest src/__tests__/Round.test.tsx` for SQLite-backed screen tests. On Android,
select surah 1 and set both ayah fields to 2. Tap `range-next`, dismiss the hand-over card and skip any tips.
Open `listen-more`, toggle `weak-toggle`, close the menu, tap a word, choose `type-forgot`, then tap the same word. Kill the app and reopen
via `home-continue`. Check the selection, switch and covering mark. Remove the mark, undo, redo
and reveal another block. Tap across blocks and pick a type. End with `round-finish`. Verify
the review count, edit without changing duration and resume. Finish again, return Home and
repeat the original range in Arabic dark mode. Check earlier tints, comparison, reopening
`home-passage-0` then `saved-0` and confirmed deletion. Keep captures local. This cannot verify physical feedback,
phone latency or the accuracy of real material.

### Manual backup (R-52)

Run `maestro test --test-output-dir artifacts/backup .maestro/backup.yaml` on a disposable
English Android phone with the system DocumentsUI picker. The flow clears app data, opens
restore from onboarding, cancels the picker and checks the settings entry after profile creation.

For the file test use only fictional profiles and the frozen synthetic build. Export a marked
round and dismiss the chooser with Back without choosing a recipient. On a disposable
debuggable emulator copy the generated file from the app's private `cache/manual-backups`
to Downloads via adb. Never upload the file. Open it with the Android picker, inspect counts,
cancel both the confirmation and the preview, then confirm. Exercise merge and replacement
on fresh installs and again with another profile, with both the synthetic and ordinary builds.
Check local selection, language and theme after restart. Compare the parsed re-export including
snapshots, excluding export time. Inspect Arabic and English captures and clear test files.

### P54b accessibility verification

Run `pnpm gate` and `pnpm colors:check`. The Round, Home and Backup suites exercise
component behavior against synthetic data. React Native Testing Library does not verify
native focus, target bounds, glyph rendering or spoken output.

On a disposable Android device repeat the [P54a checklist](handoff/P54a.md) in English
and Arabic, light and dark, on a narrow screen at normal and 1.5× or larger system text.
Use 75% and 200% passage size. Record actual TalkBack order, announcements and bounds,
then inspect saved captures in grayscale as well as color.

1. With preview data enabled, start a round and check the original two taps. Enable
   `individual-toggle` in the Listening menu. Navigate `individual-14` through
   `individual-27` after revealing the next block. Check both endpoints, overlapping marks,
   hidden-type removal, undo, redo, restart, earlier weakness and read-only review.
   Check exact separators, marker and badge placement separately in the flowing block.
2. Open a comparison and use Back, Close, Skip, a link and a direct type tap. Verify
   return to the marker or status, no focus behind the sheet and continued access to
   the bar. Page history and listen for one chronological chart including zero counts.
3. Check keyboard focus, 48 dp targets, the native Back button, duplicate profile actions,
   swatch checks, wheel selection and cancellation, and the last visible type. Verify
   that selected labels wrap and that switching language still requires confirmation.
4. Repeat backup with and without a profile, including an ordinary build without either
   developer flag. Cancel share and picker, listen for busy, errors, counts and warnings,
   then restore. Scroll to Restart, try Back and verify restart or recovery after failure.
   Complete the separate file round-trip and Android Auto Backup checks above.

### Preview privacy and About

Run `node scripts/notices.mjs` after changing local dependencies or font licenses. A normal
frozen install runs it automatically. Check About in both languages with and without the
synthetic opt-in. Expand the offline licenses with connectivity off. Keep the original legal
text and version identifiers intact. Do not follow external links during local acceptance.

Inspect each release APK with `aapt dump permissions`, `aapt dump badging` and
`aapt dump xmltree <apk> AndroidManifest.xml`. Verify launcher labels, backup agent,
rules and flags. Expect vibration and the app’s signature-protected receiver permission.
Reject network, overlay and shared storage permissions. Debug clients need Metro.
Compare packaged fonts with `assets/fonts/SHA256SUMS`, check the synthetic database
digest and ensure ordinary bundles omit both the database and spike workload.

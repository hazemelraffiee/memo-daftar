# Handoff — P0 infrastructure (2026-12-15)

## Done

- **Tooling:**
  - pnpm 10.34.10 via corepack (`node-linker=hoisted`, exact pins).
  - TypeScript 6 strict, ESLint 9 flat (with the logical-props and no-JSX-literals rules), Prettier.
  - Jest 30 + jest-expo + RNTL 14 + fast-check.
  - i18n parity and font checksum scripts.
  - `pnpm gate` runs all of the above.
  - CI in `.github/workflows/ci.yml` runs the gate. It was green on the first push to the public repo
    (`hazemelraffiee/memo-daftar`, run 49609185999).
- **App skeleton (Expo Router):**
  - Home, Settings (language, theme) and About (credits, versions).
  - ar/en via i18next. RTL switches with a guarded restart.
  - Arabic-Indic digits via `formatNumber`.
  - Light/dark theme that persists across the language switch.
  - Settings stored in `user.db` (`setting` table).
- **Fonts:** UI (IBM Plex Sans Arabic) and Quran (KFGQPC Hafs), with checksums and licenses checked by
  `pnpm fonts:verify`.
- **Native config (CNG):**
  - `plugins/withAndroidBackupRules.js` backs up only `SQLite/user.db` and `-wal`, and never `quran.db`. It has a Jest
    test.
  - NDK 27.1.12297006 and CMake 3.30.5 are pinned.
  - The release build passes lint (`FullBackupContent`).
- **Local Android build:**
  - `pnpm build:apk [debug|release] [abis]` → `artifacts/`.
  - Built this phase: debug and release `x86_64` APKs (release built with `EXPO_PUBLIC_SHOW_DEV=1`).
- **Emulator automation:**
  - `scripts/emu/session.sh` handles boot → install → steps → shutdown, all in one cw-job.
  - Steps scripts:
    - `steps-skeleton.sh` (dev client + Metro)
    - `steps-spike.sh` (release APK)
  - Overlays (ANR, dev-menu sheet, launcher) are handled in `lib.sh`.
- **Rendering spike:** `src/dev/spike`. **D-18 confirmed**: FlashList v2 with nested word `<Text>`s, marks drawn as a
  tint plus a glyph badge. The numbers are in [DECISIONS](../DECISIONS.md) ("P0 rendering spike → D-18").
- **Docs:** PLAN, ARCHITECTURE, DATA-MODEL, DATA-SOURCES, DECISIONS, MUTASHABIHAT, OPEN-SOURCE-PLAN, RELEASE, ROADMAP,
  TESTING and UX. README credits Quranpedia.net (dump version 2026-12-12). MIT LICENSE.

## Versions

Expo SDK 58.1.3 · RN 0.88.2 · React 19.3.0 · expo-router 58.1.0 · FlashList 2.3.3 · expo-sqlite 58.0.19 · i18next
27.2.13 / react-i18next 18.0.3 · TS 6.0.3 · ESLint 9.39.5 · Prettier 3.10.3 · Jest 30.5.2 · fast-check 4.11.0 · RNTL
14.1.1 · pnpm 10.34.10 · Node 22 · JDK 17 · compileSdk 37 / targetSdk 36 / minSdk 24 · AGP 9.2.1 · Gradle 9.4.1.

## How to run

The commands are listed in [CLAUDE.md](../../CLAUDE.md) and [TESTING.md](../TESTING.md). On the HeroBox server, run
heavy steps through `cw-job`:

```sh
cw-job run --token cpu=x --mem 4G --label "memo-daftar: apk" -- pnpm build:apk debug
cw-job serve --name memo-daftar-metro -- npx expo start --dev-client --port {port}
cw-job run --token cpu=x --mem 3G --label "memo-daftar: emu" -- \
  bash scripts/emu/session.sh scripts/emu/steps-skeleton.sh artifacts/memo-daftar-debug-0.1.0-x86_64.apk
```

## Screenshots checked (`artifacts/screens/`, not committed)

- **English:**
  - `en-home`, `en-settings`, `en-about`
  - `en-home-dark-after-switch`: dark mode survives the language switch.
- **Arabic:**
  - `ar-home`, `ar-settings`, `ar-about`, `ar-settings-dark`
  - The layout is RTL, the back arrows are mirrored, digits are Arabic-Indic (٦٬٢٣٦), and the KFGQPC sample renders
    with the ayah ornament.
- **Spike:** `spike-0…7` cover the three mark styles, the scroll, the end of juz' 1 and FlatList with marks.

## Open issues

1. **Git identity (P0-24):** commits are authored as `Teknora-Shared <info@teknora.de>`. The owner may want their own
   identity or a noreply address before many more commits land.
2. **KFGQPC data terms:** the owner must approve and record them at the start of P1, before any data lands in the repo.
3. **P0.5 owner inputs:**
   - Private security contact email
   - Hafs text reviewer
   - `main` ruleset
   - Labels and About text/topics
4. **Emulator limits:**
   - The software GPU makes frame timings meaningless.
   - The first FlashList render was 0.7–1.1 s.
   - P1/P3 must re-measure on a real phone.
   - One emulator session takes ~7 min, plus Metro for the dev client.
5. **Dev-client screenshots** show the Expo dev banner. Release screenshots don't.
6. **Arabic About screen** shows the version as Latin `0.1.0`. This is minor: decide whether version strings get
   Arabic-Indic digits.
7. **Not done yet:**
   - Launcher label per locale (`supportedLocales`)
   - Maestro flows (P3)
   - The WAL checkpoint before backup (P5)
8. **Local branch `backup/pre-p0-28`** still holds the old quran.com fixture. **Never push it.** Delete it once the
   rewritten history has been pushed and checked (`git branch -D backup/pre-p0-28`).

## Next

**P0.5 (open-source readiness)** per ROADMAP, then **P1**: record the KFGQPC terms, then build the `hafsData` pipeline
that produces `assets/data/quran.db`.

# CLAUDE.md — Memo Daftar · دفتر الحفظ

Expo/React Native Android app (iOS later): the listener's notebook for Quran memorization rounds. Public repo
`hazemelraffiee/memo-daftar`, MIT.

**Read first:** [docs/PLAN.md](docs/PLAN.md) (the contract; **PLAN wins over BRIEF.md**, which is kept as history),
the latest handoff in [docs/handoff/](docs/handoff/), and [docs/DECISIONS.md](docs/DECISIONS.md). Decide small
things yourself and log them in DECISIONS; ask Hazem before sensitive changes, source approval, account or repository settings, spending or
changing a D-decision.

## Code reuse rule

The concept comes from `iz-stuttgart/mizan` (private, owned by IZ Stuttgart). **Never copy source files from mizan**
— this repo is public. Reimplement from public facts (DATA-SOURCES.md). If the owner ever confirms relicensing
rights, record it in DECISIONS first.

## Stack (exact pins; details in docs/ARCHITECTURE.md)

Expo SDK **58.1.3** · React Native **0.88.2** (New Architecture) · React 19.3.0 · Expo Router 58.1 (typed routes) ·
FlashList 2.3.3 · expo-sqlite 58.0.19 · i18next 27 / react-i18next 18 / expo-localization · TypeScript 6.0.3 strict ·
ESLint 9.39.5 (flat, eslint-config-expo) · Prettier 3.10 · Jest 30 + jest-expo + RNTL 14 + fast-check 4 ·
**pnpm 10.34.10** via corepack (`node-linker=hoisted`, `save-exact=true`) · Node 22 · JDK 17.
Android: compileSdk 37, targetSdk 36, minSdk 24, NDK 27.1.12297006, CMake 3.30.5, AGP 9.2.1, Gradle 9.4.1.

Upgrades: `npx expo install --check` must stay clean; pin exactly; log the bump in DECISIONS.

## Commands

| Command                                      | What                                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `pnpm install`                               | Install (heavy: run via cw-job, see below)                                                          |
| `pnpm gate`                                  | typecheck → lint → fonts:verify → test. Must be green before pushing.                               |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | Individually. `lint` = ESLint + Prettier check + i18n parity.                                       |
| `pnpm format`                                | Prettier write                                                                                      |
| `pnpm i18n:check` / `pnpm fonts:verify`      | Message parity / font checksums + licenses                                                          |
| `pnpm build:apk [debug\|release] [abis]`     | Prebuild + Gradle → `artifacts/memo-daftar-<variant>-<version>-<abis>.apk` (default `debug x86_64`) |
| `pnpm start`                                 | Metro for the dev client                                                                            |

## Heavy work on this server: always `cw-job`

The box has ~7.6 GB RAM and 4 cores and is shared with other chats.

- Gradle (one build at a time, bounded heap already set in `build-apk.sh`):
  `cw-job run --token cpu=x --mem 4G --label "memo-daftar: apk" -- pnpm build:apk debug`
- Full install: `cw-job run --token cpu=s --mem 900M --label "memo-daftar: pnpm install" -- pnpm install`
- Full jest: `cw-job run --token cpu=s --mem 1500M --label "memo-daftar: jest" -- pnpm test`
- Emulator: `--token cpu=x --mem 3G` (there is no `emulator` token; `cpu=x` makes it exclusive); boot, install, drive
  and shut down inside **one** job script (`scripts/emu/session.sh`).
- Metro: `cw-job serve --name memo-daftar-metro -- npx expo start --dev-client --port {port}`; stop with
  `cw-job stop memo-daftar-metro`.
- `cw-job run` returns after ≤ 60 s (exit 75 = still running; the chat is resumed with the result). Never pipe it into
  `tail`/`grep`; read logs with `cw-job log <id>`. Never start servers or builds with `&`/`nohup`, never `pkill -f`.
- Give honest `--mem` values: the scheduler keeps a 2 GB reserve (`~/.config/code-web/jobs.json`).

## Conventions

- **Native code is generated** (CNG): `android/`, `ios/` are gitignored. Native changes go through `app.config.ts`
  or a plugin in `plugins/` (CommonJS, `// @ts-check`, with a Jest test).
- **Logical style props only** in `src/**`: ESLint bans `left/right`, `margin/padding{Left,Right}`,
  `border{Left,Right}{Width,Color}`, physical corner radii, `textAlign: 'left'|'right'`, `writingDirection: 'ltr'`.
- **No string literals in JSX** (`react/jsx-no-literals`): every string goes in `messages/{ar,en}/<ns>.json`,
  same keys/placeholders in both (parity script). Glyphs/punctuation too — put them in messages or constants.
- Numbers in UI: `formatNumber(n, lang)` (Arabic-Indic digits in Arabic). Quran ayah numbers: verbatim from data.
- Fonts: choose weight by `fontFamily` (`tokens.fonts.ui*`), never `fontWeight`. Quran text only in
  `fonts.quran`; never render UI text or curated notes in the Quran font.
- Quran text: byte-for-byte, no normalization, never split words on whitespace (PLAN §4).
- Mistake type ids are stable strings in `src/domain/mistakeTypes.ts`; never rename or reuse.
- Pure logic in `src/domain` (no React, no IO), unit + property tested. Routes in `src/app` stay thin.
- Tests next to code in `__tests__/`. RNTL 14: `await render(...)`.
- Commit in logical steps on a fresh topic branch from updated `origin/main`, conventional-commit style (`feat:`, `fix:`, `docs:`, `chore:`, `data:`).
  Never commit APKs, keystores, `.env*` or generated native folders.

## Pull requests (including owner changes)

- Review every outgoing commit and run `pnpm gate` before pushing. Push only the named topic
  (`git push origin HEAD:refs/heads/<topic>`). Never push main, force, publish old history or bulk-push.
- Open a PR to main. Sync with main and repeat checks after changes. CI also runs the four synthetic
  [data checks](docs/handoff/P1.md#integration-status). Resolve conversations and require GitHub
  Actions `gate` on the current revision. Routine green PRs may merge. No dependency automerge.
- Follow [accuracy review](docs/QURAN-REVIEW.md) even on owner PRs. Before any real input, excerpt or
  derived asset enters a pushed ref, document rights and get explicit per-source approval from Hazem.
  Use synthetic inputs only until then. Never publish the retired API fixture.
- CODEOWNERS routes requests. Zero blanket approvals does not waive sensitive review. If the check
  breaks, repair it through a PR. Escalate a lockout to Hazem for separate authorization, record any
  emergency settings change, restore and reverify protections and review affected commits afterward.

## Gotchas

- **SDK 58:** top-level `splash` was removed from ExpoConfig → configure via the `expo-splash-screen` plugin.
  `reloadAppAsync` is exported from `expo` (works in release, unlike `DevSettings.reload`).
- **RTL** needs a restart: `syncDirection()` + `reloadAppAsync()` in `_layout.tsx`, with a one-shot
  `rtl_reload_guard` setting against loops.
- **pnpm 12** is a native binary corepack 0.32 can't run → pinned pnpm 10 (`packageManager`).
- **ESLint 10** breaks eslint-plugin-react → stay on ESLint 9 until it is supported.
- **TypeScript 6** needs `"types": ["jest","node"]` in tsconfig for Jest globals.
- **expo-font plugin:** Android font family = file name without `.ttf`.
- **i18next:** use `createInstance()` (default instance trips `import/no-named-as-default-member`); init is
  synchronous (`initAsync: false`).
- **React Compiler lint** (`react-hooks/purity`, `immutability`): no `performance.now()` or mutation during render;
  keep timing probes in module scope or effects.
- `textDecorationColor` is ignored on Android: use background tints + glyph badges for marks (D-18).
- The emulator (`car-emu-phone`) uses a software GPU: frame timings are pessimistic compared with a real phone.
- The `setting` table in `user.db` exists since P0; the first drizzle migration must adopt it
  (`CREATE TABLE IF NOT EXISTS`).
- `EXPO_PUBLIC_SHOW_DEV=1` at build time exposes the dev section (spike) in release builds.

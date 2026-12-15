# Testing

## 1. Tiers

| Tier           | Tool                                                                   | Where      | Command             |
| -------------- | ---------------------------------------------------------------------- | ---------- | ------------------- |
| Types          | `tsc --noEmit` (strict)                                                | local + CI | `pnpm typecheck`    |
| Lint           | ESLint (Expo + direction ban + no JSX literals), Prettier, i18n parity | local + CI | `pnpm lint`         |
| Assets         | Font checksums + licenses present                                      | local + CI | `pnpm fonts:verify` |
| Unit/component | Jest (`jest-expo`) + RNTL 14 + fast-check                              | local + CI | `pnpm test`         |
| Data (P1)      | `quran:verify`, `mutashabih:verify`                                    | local + CI | —                   |
| E2E (P3)       | Maestro flows on the emulator                                          | local only | via `cw-job`        |
| Manual/visual  | Emulator screenshots read back                                         | local only | via `cw-job`        |

`pnpm gate` = typecheck → lint → fonts:verify → test. It must be green before every commit that is pushed.

## 2. Unit and property tests

- Tests live next to the code in `__tests__/` folders (`src/**`, `plugins/**`).
- `jest.setup.ts` replaces `expo-sqlite` with an in-memory fake (`execSync`, `getFirstSync`, `runSync`), enough for
  the settings store. P2 replaces it with a real SQLite (better-sqlite3 behind the same interface) for repository
  tests.
- RNTL 14: `render()` is async — `await render(<X />)`.
- Pure logic gets **fast-check** properties (P2): round reducer (undo∘do = identity, redo after undo restores,
  no duplicate `(type, start, end)`, normalized spans), range math (shortcut → `[start, end]` within 1..6236),
  weakness (monotone in hits, bounded by `Σ 0.5^(i/H)`), word diff, backup round-trip.
- Coverage: `src/domain` ≥ 90 % lines from P2 (`pnpm test --coverage`); `src/dev` and `src/app` are excluded.

On this server run the full suite through `cw-job` when it gets heavy:
`cw-job run --token cpu=s --mem 1500M --label "memo-daftar: jest" -- pnpm test`. Single files directly:
`pnpm jest src/i18n`.

## 3. Android emulator on this server

- SDK `~/Android/sdk`; AVD **`car-emu-phone`** (Pixel 7 profile, 1080×2400, 420 dpi, android-36 google_apis x86_64,
  2 GB RAM, software GPU — `hw.gpu.enabled=no`, so rendering is CPU-bound and slower than a real phone).
- The emulator is an exclusive resource: always run it under `--token cpu=x` (this server has no `emulator` token, P0-29), and never start it with `&`.
- Build the APK first (one Gradle build at a time):
  `cw-job run --token cpu=x --mem 4G --label "memo-daftar: apk" -- pnpm build:apk debug`
- A debug dev-client APK needs Metro:
  `cw-job serve --name memo-daftar-metro -- npx expo start --dev-client --port {port}`, then on the device
  `adb reverse tcp:8081 tcp:<port>` (or open `memodaftar://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A<port>`; add `&__expo_disable_onboarding=1&__expo_disable_auto_launch=1` to skip the dev menu sheets).
- For timing (spike, P3 latency) use a **release** build (`pnpm build:apk release`), JS bundled, with
  `EXPO_PUBLIC_SHOW_DEV=1` to expose the dev screens.
- A session script runs the emulator, installs, drives `adb`, takes screenshots into `artifacts/screens/`, and shuts
  the emulator down, all inside one `cw-job run --token cpu=x --mem 3G` job (see
  `scripts/emu/session.sh` and its `steps-*.sh`).

### Screenshot review

Screenshots are not "taken" until they are **read back** and checked: direction (RTL in Arabic: back arrow, text
alignment, list order), clipping, font (Quran text in the KFGQPC font with ayah ornaments; UI in Plex), digits
(Arabic-Indic in the Arabic UI), dark/light. Record what was checked in the phase handoff.

## 4. Maestro (P3)

Not installed in P0. P3 installs the Maestro CLI under `~/.maestro` (official installer; Java 17 is present), adds
flows under `.maestro/` (testIDs such as `home-new-round`, `settings-lang-ar`, `type-forgot` are already in place),
and runs them with `cw-job run --token cpu=x --mem 3G -- maestro test .maestro/`. Flows take
screenshots with `takeScreenshot`, which are read back as above.

## 5. Backup (P5)

`adb shell bmgr enable true`, `adb shell bmgr backupnow io.github.hazemelraffiee.memodaftar`, uninstall, reinstall,
`adb shell bmgr restore …`; check that `user.db` returned and `quran.db` was not part of the backup (local transport
via `adb shell bmgr transport com.android.localtransport/.LocalTransport`).

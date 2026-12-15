# Release

## 1. Build variants

| Variant          | How                                                    | Signing                   | Use                                                               |
| ---------------- | ------------------------------------------------------ | ------------------------- | ----------------------------------------------------------------- |
| Debug dev client | `pnpm build:apk debug [abis]`                          | debug keystore            | Development with Metro                                            |
| Release-like APK | `pnpm build:apk release [abis]`                        | debug keystore (until P6) | Performance checks, sideload testing                              |
| Store AAB (P6)   | `./gradlew bundleRelease` after prebuild, via `cw-job` | upload key (below)        | Play Console                                                      |
| EAS (fallback)   | `eas build -p android --profile production`            | EAS-managed or upload key | If local builds become impossible; needs the owner's Expo account |

ABIs default to `x86_64` for the emulator. Release builds for phones use
`arm64-v8a,armeabi-v7a` (plus `x86_64` for Chromebooks if wanted). On this server always run Gradle through
`cw-job --token cpu=x --mem 4G`, one build at a time.

Versioning: `version` in `package.json`/`app.config.ts` (semver) and `android.versionCode` (integer, +1 for every
upload). The application id `io.github.hazemelraffiee.memodaftar` never changes.

## 2. Signing (P6)

- Play App Signing (Google holds the app signing key). We keep only an **upload key**.
- Upload keystore lives **outside the repo** (e.g. `~/.config/memo-daftar/upload.jks`), password in a local file
  outside the repo or a password manager; `*.jks`, `*.keystore`, `.env*` are gitignored.
- Signing is injected by a small config plugin reading environment variables at build time — never by editing
  `android/`.

## 3. Play Store checklist

Owner actions are marked **[Hazem]**.

- [ ] **[Hazem]** Google Play developer account ($25 one-time), identity verification.
- [ ] **[Hazem]** Final name check on the Play Store for "Memo Daftar" / "دفتر الحفظ".
- [ ] **[Hazem]** Create the app in Play Console (default language Arabic or English), enable Play App Signing,
      register the upload key certificate.
- [ ] Store listing ar/en: title ("Memo Daftar – Quran Hifz Notebook" / "دفتر الحفظ – تسميع ومراجعة"), short and
      full description, screenshots (phone; from emulator flows), feature graphic, icon 512².
- [ ] Privacy policy URL: GitHub Pages rendering of `PRIVACY.md`.
- [ ] Data safety form: **no data collected, no data shared**; data is not encrypted in transit because nothing is
      transmitted; users can delete data by deleting profiles or uninstalling. Backup via Android Auto Backup is the
      OS's feature (Google's policy: OS backup does not count as collection by the app).
- [ ] Content rating questionnaire (reference/education app, no user-generated public content).
- [ ] Target API level as Play requires at submission time (targetSdk 36 now).
- [ ] App category: Education (or Books & Reference). Contains ads: **No**.
- [ ] Internal testing track first, then closed testing if required for a new personal account, then production.
- [ ] Credits in the About screen and README verified (fonts, KFGQPC data, Tanzil, Quranpedia.net with link + version).

## 4. Pre-release checks

`pnpm gate`; data verify scripts; Maestro suite on the emulator; release-build latency check; backup round-trip and
`bmgr` test; screenshots in both languages and both themes read back; `git status` clean; tag `vX.Y.Z`.

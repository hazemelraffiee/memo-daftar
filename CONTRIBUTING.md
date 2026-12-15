# Contributing · المساهمة

<div dir="rtl" align="right">
<p>ابحث أولًا في <a href="https://github.com/hazemelraffiee/memo-daftar/issues">البلاغات</a>.
يمكنك الإبلاغ عن خلل أو اقتراح ترجمة مع ذكر الشاشة والعبارة البديلة دون تثبيت التطبيق.
للاختبار جرّب اللغتين واتجاهَي العرض. ولإصلاح صغير افتح فرعًا من الفرع الرئيسي وأرسل طلب دمج محدّدًا.
ناقش الميزات الجديدة قبل البدء.</p>
<p>للإبلاغ عن خطأ في النص اذكر رقم السورة والآية وإصدار التطبيق فقط. لا ترفع نصوصًا أو صورًا للمصحف أو بيانات شخصية أو تفاصيل ثغرات.</p>
</div>

[Search issues](https://github.com/hazemelraffiee/memo-daftar/issues) before opening one.
Report a bug with steps, expected and actual results, version, Android API and locale. For a wording
suggestion, name the screen and propose a replacement in Arabic or English. No install needed.
For testing, try the [emulator walkthrough](docs/TESTING.md#3-android-emulator). Small fixes are welcome.
Discuss features first against the [plan](docs/PLAN.md) and [roadmap](docs/ROADMAP.md).

Follow the [code of conduct · قواعد السلوك](CODE_OF_CONDUCT.md).
Use [private security reporting · الإبلاغ الخاص عن الثغرات](SECURITY.md) or the
[accuracy form · بلاغ دقة النص](https://github.com/hazemelraffiee/memo-daftar/issues/new?template=1-quran-data.yml). Never post
private details, backups or vulnerability reports publicly. For accuracy issues give the reference
and app version without quoting the text or uploading images.

## JavaScript and docs

Fork the repository, clone your fork and branch from current upstream main. Use your fork’s URL below.

```bash
git clone https://github.com/YOUR-USERNAME/memo-daftar.git
cd memo-daftar
git remote add upstream https://github.com/hazemelraffiee/memo-daftar.git
git fetch upstream main
git switch -c fix/short-description upstream/main
```

Install Node 22 (see `.nvmrc`, or run `nvm install` and `nvm use` with nvm).
Corepack reads the pnpm 10.34.10 pin from `package.json`. Use a Node installation with Corepack available.

```bash
corepack enable
pnpm --version
pnpm install --frozen-lockfile
pnpm gate
```

No Android tools, Expo account or hosted build service are needed for these checks.
Install generates an ignored **synthetic** rendering fixture. Use it only to test mechanics.
Keep exact dependency pins and commit intentional lockfile updates.

The gate runs strict TypeScript, lint (ESLint, Prettier and message parity), font hashes and
license checks, then Jest. Run `pnpm exec jest src/i18n --runInBand` for focused tests,
`pnpm i18n:check` for messages and `pnpm format` to rewrite formatting across the tree.
Check the diff for unrelated edits. Data verifiers are planned for P1.

## Android

Use Bash, JDK 17, Android SDK Platform 37, platform-tools, Android Emulator, NDK 27.1.12297006
and CMake 3.30.5. Install via Android Studio’s SDK Manager (show package details) and accept the SDK
licenses. The build script uses GNU `sha256sum`. On macOS with Homebrew coreutils, add
`$(brew --prefix coreutils)/libexec/gnubin` to PATH. Set `ANDROID_HOME` to the SDK location shown
in Android Studio. For example, on Linux:

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
java -version
adb devices
adb shell getprop ro.product.cpu.abi
```

Start one emulator in Device Manager before the adb checks. Use an authorized AVD (API 24 or
later) listed as `device`. Project validation currently uses emulators only.
For an x86_64 image, run from the project root:

```bash
abi=x86_64
pnpm build:apk debug "$abi"
version=$(node -p "require('./package.json').version")
adb install -r "artifacts/memo-daftar-debug-$version-$abi.apk"
adb reverse tcp:8081 tcp:8081
pnpm start
```

Launch Memo Daftar, enter `http://127.0.0.1:8081` in the installed development client and connect.
Expo Go lacks the app’s native configuration. Expect Home with a language-specific title and Settings.
For JS changes, keep Metro running. Rebuild after native dependency or plugin changes.
Clean prebuild replaces generated Android files. Put native changes in `app.config.ts` or tested
CommonJS plugins in `plugins/`. Keep generated `android/` and `ios/` out of Git.

- **ABI mismatch** — match the emulator’s reported ABI. For ARM64 (also common on phones),
  `pnpm build:apk debug arm64-v8a` produces `artifacts/memo-daftar-debug-${version}-arm64-v8a.apk`.
  Set `abi=arm64-v8a` in the walkthrough. See [build variants](docs/RELEASE.md) for bundled JS builds.
- **Metro unreachable** — check `curl http://127.0.0.1:8081/status` on the host. For another port,
  run `pnpm start --port 8082` and `adb reverse tcp:8081 tcp:8082`. Keep the client URL unchanged.
- **SDK missing** — check `$ANDROID_HOME/platform-tools/adb` and installed versions. The script’s
  fallback directory may differ from your SDK location, including letter case.
- **Signature conflict** — use the matching signing key locally or create a separate AVD.
  Preserve existing app data. Never share keys or wipe a working installation.

## Code and translations

- Keep routes in `src/app` thin. Keep `src/domain` free of React and I/O. Add unit and property tests
  for logic, alongside code in `__tests__/` (route tests outside the router tree). Use `await render(...)`
  with React Native Testing Library. See [architecture](docs/ARCHITECTURE.md) and [testing](docs/TESTING.md).
- Use theme tokens and the UI font family for each weight. In `src/**` use logical start/end offsets,
  margins, padding, borders and corner radii. Lint rejects physical left/right variants, physical text
  alignment and forced LTR writing direction. Use `formatNumber` for UI numbers. Preserve ayah numbers verbatim.
- Translate UI only. Edit matching files under `messages/{ar,en}/{common,screens,settings,dev}.json`.
  Add new keys in both locales, preserving placeholders such as `{{value}}` and their meaning.
  No JSX literals, including punctuation. Check visible props and accessibility labels manually too.
- **Glossary** — تسميع means a memorization round with a human listener. متشابهات (mutashabihat)
  are similar ayat. Use the [seven bilingual mistake labels](docs/PLAN.md#54-marking) and never rename
  or reuse [stored IDs](src/domain/mistakeTypes.ts). Include screen context and request native-speaker
  review. Check wrapping and truncation in both directions after a language switch and restart.

## Accuracy and permissions

Follow [A-1 through A-6](docs/PLAN.md#4-accuracy-rules-non-negotiable) and the
[accuracy review guide](docs/QURAN-REVIEW.md). Never normalize or split display
text, edit font files or translate source notes. Reserve the Quran font for Quran text.
Use synthetic examples only. Before pushing any real source, excerpt, derived data or screenshot,
record rights for each use in [DATA-SOURCES](docs/DATA-SOURCES.md) and obtain Hazem’s explicit approval
for each source. This includes forks and PR branches. Hazem must compare and approve the final sensitive
diff for text, segmentation, mapping, rendering, fonts, checksums or Arabic notes. Record the evidence
on the PR. Flag discrepancies immediately.

## Pull requests

1. Keep one change per branch. Run `pnpm gate`, inspect `git diff --staged` and check your Git author
   identity before committing. Exclude private predecessor code, real user data, keys, environment
   files, APKs and native build outputs. Check every outgoing commit.
2. Push only your topic branch to your fork. Open a PR to upstream `main`. Use a concise squash title
   starting with `feat:`, `fix:`, `docs:`, `chore:` or `data:`. Explain why, what changed and how
   you tested it. For UI changes include Arabic RTL and English LTR evidence with fictional data.
   Use written observations when captures cannot be shared.
3. Include this confirmation in the PR. No CLA or DCO sign-off is required.

   - [ ] I wrote this work or have permission to contribute it. I submit original work under MIT
         and have declared all third-party terms and credits.

4. Respond to feedback with examples and tests. Discuss the change respectfully, ask for clarification
   when needed and resolve threads after agreement. Sync with main and rerun checks after changes.
   Maintainers can squash routine PRs after green CI. Sensitive changes require the review above.

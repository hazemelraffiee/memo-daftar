# Open-source readiness · Memo Daftar · دفتر الحفظ

Proposal for Hazem · 2026-12-15 · P0 working-tree snapshot, before the final handoff.
[PLAN](PLAN.md) governs. This is a proposed addition to the [roadmap](ROADMAP.md), with no changes to
D-01…D-18. **[Hazem]** marks an owner decision, account action or approval. Remote settings are unverified.
Recheck the P0 handoff, screenshots, workflow names and publication state when picking this up.

> **Status 2026-12-15:** §1 is resolved for P0 by [DECISIONS P0-28](DECISIONS.md): the quran.com fixture was
> removed from the unpushed history and is local-only, and P1 switches to KFGQPC data after recording its terms.
> The remaining steps are scheduled as P0.5 in the [roadmap](ROADMAP.md).

**First priority is the right to publish the data.** Then spend a short P0.5 making it easy to report a
problem, contribute safely and understand what works today. Reuse P3–P6 acceptance work for the polished
README and release. A solo maintainer should have one issue queue, one CI gate and one supported distribution
channel at launch.

## 1. Before publishing any affected commit

The existing [MIT license](../LICENSE) correctly separates code from third-party material. The
[source inventory](DATA-SOURCES.md) records impressive detail about provenance and hashes. However, the
quran.com entry gives credit without documenting permission to republish. This affects **P0 already**.

- `scripts/spike/fetch-fixture.mjs` fetched from the legacy v4 API. Commit `00c273f` contains
  `src/dev/spike/fixture.json` with 148 ayat, 2,522 words, markers and metadata. Trimming fields and
  using a dev screen leave the data downloadable. Check imports in the production bundle too.
- [Quran Foundation developer terms](https://api-docs.quran.foundation/legal/developer-terms/)
  (updated 2026-11-20, §§1, 2.2, 3.1) explicitly treat public source repositories as redistribution,
  prohibit that use for covered content, and restrict persistent offline copies. Content Sync requires
  ongoing refresh and does not authorize bundling a database. The
  [migration guide](https://api-docs.quran.foundation/docs/quickstart/migration/) identifies this legacy
  endpoint as deprecated from 2026-12-01. I found no separate grant for this legacy response. Confirm
  applicability with the provider. Moving to authenticated endpoints would not solve these rights or
  satisfy the app's offline contract.
- **[Hazem] Hold the affected history from publication pending clearance.** Before first push, inspect all
  outgoing refs, generated files, examples and media. If rights are unresolved, prepare a clean publication
  history with the fixture and fetch dependency removed or replaced by an independently permitted fixture.
  Use clearly labelled synthetic UI test inputs only for mechanics, never as Quran or as proof of accurate
  rendering. Rerun the spike on cleared Hafs material. A deletion commit alone leaves earlier blobs public.
  If already pushed, pause further distribution, inventory releases, forks and caches, seek provider guidance
  and coordinate removal with collaborators and GitHub as appropriate. Only the owner authorizes history
  replacement. Existing clones cannot be recalled.
- **P1 stop condition:** no public raw files, derived indexes, exported snapshots or bundled database from
  this source without affirmative rights for each use. Seek clarification of existing rights, otherwise
  source text, word positions, markers and boundaries independently with documented redistribution and
  offline rights. Validate against A-1…A-6, including known split and juz' discrepancies. Escalate any
  contract change to **[Hazem]** and log the resolution in DECISIONS. No runtime download workaround.
  Work on contributor docs and tests can proceed independently.

### Rights checklist for every source

Extend DATA-SOURCES with upstream URL, version/date, hash, license evidence, allowed transformations,
permissions for Git history / app / downloadable data / promotional images, notices and reviewer.
Record unknowns explicitly. Recheck on refresh. This is release risk assessment, not legal clearance.

| Material                            | Required treatment and remaining gap                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Original code, docs and UI messages | Keep MIT and copyright notice. Accept original submissions under the same terms. Never import code or files from the private predecessor. Keep third-party exceptions visible in README and the distributed notices. Check GitHub's license detection after push because LICENSE includes an appendix.                                                                                                                                                                                                             |
| KFGQPC Hafs v2.2 font               | [Embedded terms](../assets/fonts/kfgqpc/LICENSE.txt) grant free use, copying and distribution with the license but also restrict reproduction, sale and modification. Preserve the original file, license and credit together, verify SHA-256, never subset, re-encode or rename internally. Confirm coverage of downstream mirrors and embedding given the conflicting reproduction language. Verify the license actually reaches the APK. Font rights do not grant text rights.                                  |
| IBM Plex Sans Arabic                | Keep [OFL 1.1 and copyright](../assets/fonts/ibm-plex-sans-arabic/OFL.txt) with the bundled fonts. Preserve checksums and include notices offline.                                                                                                                                                                                                                                                                                                                                                                 |
| KFGQPC reference JSON and Tanzil    | Cross-check only. For the mirrored JSON keep only hash and retrieval instructions until redistribution is clear. [Tanzil](https://tanzil.net/docs/Text_License) identifies CC BY 3.0 and specifies verbatim copying, intact copyright block, source and link. Preserve these in any permitted copy, never silently modify it or substitute it for the word data. Keep unclear inputs outside distributed artifacts and distinguish optional local comparison from mandatory reproducible CI checks.                |
| Quranpedia                          | [Dump terms](https://quranpedia.net/dumps/LICENSE.md) distinguish in-app use from full or partial downloadable republication. Keep this line in README, DATA-SOURCES, About and alongside redistributed datasets, including derived exports. **Mutashabihat data: [Quranpedia.net](https://quranpedia.net), dump version 2026-12-12.** Verify the manifest, hash, exclusions and note rights on refresh. Update `src/data/sources.ts`, both locales and credits together. Document HTML removal and deduplication. |
| Dependencies and outputs            | Inventory JS and native runtime licenses, bundled assets and required notices from the actual release build. Generate or maintain `THIRD_PARTY_NOTICES.md` with component, version, copyright, license text/link as required and changes. Bundle required full texts offline under R-61. Trace computed similarity back to its inputs even when the algorithm is original.                                                                                                                                         |

## 2. Give the README two clear audiences

[README](../README.md) already has a good listener-focused pitch, status, roadmap, build commands,
credits and privacy link. The Arabic title alone does little for Arabic readers. The opening describes
future features in the present tense, the build stops before installation, and contributors are sent
to agent instructions. No installable public build, CI badge or checked-in gallery was evident at review.

**Proposed reading order for README.md**

1. **Hero now.** Keep the bilingual name as real text. Use a short English promise and a separate
   right-aligned RTL paragraph, tested on GitHub mobile. Suggested Arabic copy for native review:

   <div dir="rtl" align="right">
   دفتر الحفظ تطبيق قيد التطوير لجلسات تسميع القرآن الكريم. يختار الحافظ المقطع ويُناول هاتفه للمُسمِّع، فيُسجّل المُسمِّع الأخطاء عند الكلمات نفسها. وبعد التسميع يراجع الحافظ أخطاءه ومواضع الضعف المتكرّرة. يعمل التطبيق دون اتصال بالإنترنت، بلا إعلانات أو تتبّع.
   </div>

2. **Availability in both languages.** Say what runs today, what is planned, Android first and iOS later.
   At P0 say “Developer preview · no public APK or Play listing” and “نسخة تجريبية للمطوّرين · لم تُنشر بعد”.
   Link [roadmap](ROADMAP.md) and [contract](PLAN.md). Explain human listening, Hafs only, free use,
   no tracking, local history and optional OS/manual backups. Scope offline claims to production.
   Use one linked [main CI badge](https://github.com/hazemelraffiee/memo-daftar/actions/workflows/ci.yml/badge.svg?branch=main)
   pointing to the workflow after its first green run. Add a release badge only with a real release.
   Label MIT as **code**. Avoid decorative counts and broken store links.
3. **Show the flow.** Use P0 captures only if representative, cleared and captioned as skeletons.
   Prefer two real narrow screenshots at P3, Arabic listener and English review, then a P4 weak-spots
   view. Store optimized files in `docs/media/readme/` with descriptive bilingual alt text, readable
   phone layout and a static alternative. Add one short, small, non-flashing GIF of selection → mark →
   review from the same tested build. Use fictional profiles, inspect glyphs and crops, avoid real histories,
   link full-size stills. Refresh with P6 icon, both themes and store captures. Keep originals out of Git.
4. **Install, then build.** P6 link the live [Play listing](https://play.google.com/store/apps/details?id=io.github.hazemelraffiee.memodaftar)
   only after public availability. State supported Android minimum (currently API 24), APK availability
   and official channels. Never present an AAB, debug APK or CI artifact as an end-user download.
   Keep a short tested source path through installation and Metro, then link CONTRIBUTING for variants.
5. **Help and trust.** Prominent Arabic/English links to report an accuracy problem, a bug or a private
   vulnerability. Link contribution guide, conduct, changelog, privacy, credits and license. Keep current
   source links and versioned Quranpedia credit visible. Distinguish planned, cross-check and shipped
   sources and update after §1 is resolved.

Useful patterns from [Quran for Android](https://github.com/quran/quran_android#contributing) include
a curated contributor queue, discuss-first features, translator credit and an exact build variant.
[Bluesky's RN app](https://github.com/bluesky-social/social-app#readme) separates install links,
build instructions and contribution expectations. Borrow their navigation, keep this project's scope small.

## 3. Contributor path and house rules

**CONTRIBUTING.md** should work from a clean fork without an owner account, server or Expo service.

- Start with Arabic and English entry points for reporting, translation, testing and small fixes.
  Search first, agree scope before features, fork, branch from `main`, keep PRs focused and use
  `feat:`, `fix:`, `docs:`, `chore:` or `data:`. Explain review, squash title, tests and respectful
  disagreement. No private source, user backups, keys, environment files, APKs or generated native folders.
- Give a JS-only path with Node 22 from `.nvmrc`, Corepack enabled, pnpm 10.34.10 from `packageManager`,
  `pnpm install --frozen-lockfile` and `pnpm gate`. Explain typecheck → lint (ESLint, Prettier, parity)
  → font integrity/licenses → Jest. Include `pnpm format`, focused tests, and P1 verification once wired.
  Translators can propose wording in an issue without installing Android.
- For device work document Bash, JDK 17, Android SDK platform 37, platform-tools, NDK 27.1.12297006,
  CMake 3.30.5, accepted SDK licenses, `ANDROID_HOME`, adb on PATH and an authorized device or ordinary
  AVD. Verify ABI with `adb shell getprop ro.product.cpu.abi`. Example for one x86_64 emulator:

  ```bash
  pnpm build:apk debug x86_64
  adb install -r "artifacts/memo-daftar-debug-$(node -p "require('./package.json').version")-x86_64.apk"
  adb reverse tcp:8081 tcp:8081
  pnpm start
  ```

  Open the installed dev client and connect to Metro. Show the matching `arm64-v8a` build and filename
  for phones. Cover wrong ABI, port, SDK path, Linux `sha256sum` portability and signing conflicts
  without telling users to erase data. Native edits belong in `app.config.ts` or tested plugins.
  Clean prebuild regenerates native folders. Use dev client, not Expo Go.

- Explain thin routes, pure domain code and property tests, stable mistake IDs, adjacent tests,
  `await render`, theme tokens and font families per weight. Require RTL/LTR evidence for UI changes.
  In `src/**` use start/end offsets, margins, padding, borders and logical corners. ESLint rejects
  physical left/right variants, physical text alignment and forced LTR writing direction. Use
  `formatNumber` for UI, preserve ayah numbers. Explain JSX literal ban, including punctuation,
  and review visible props and accessibility labels even where lint ignores them.
- Link §4's future review guide. **No CLA or mandatory DCO now.** A PR checkbox confirms authorship or
  permission, MIT for original work and declared third-party terms. A CLA adds rights administration
  without a relicensing need. A [DCO](https://developercertificate.org/) sign-off can add per-commit
  provenance later but exposes an email and adds friction for casual translators. Neither clears datasets.

**Separate environments.** Replace README's CLAUDE link with CONTRIBUTING. Make
[TESTING](TESTING.md), [ARCHITECTURE](ARCHITECTURE.md), [RELEASE](RELEASE.md) and script help use
portable commands first. Inventory `cw-job`, fixed AVD names, paths and host assumptions in
`scripts/emu/{session,lib,steps-skeleton}.sh` and `scripts/build-apk.sh`. Describe portable manual
equivalents or parameterize helpers. Keep mandatory shared-host scheduling and emulator locks in
CLAUDE.md or an owner runbook referenced there. Preserve AGENTS routing, historical BRIEF and DECISIONS,
including P0-23, with a scope note. All tracked runbooks remain public. Keep sensitive host details outside
Git. Review P0-24 author identity and outgoing history before publishing.

**Translations.** Keep PRs as the source of truth for two locales. Document a glossary for تسميع,
mutashabihat and mistake types, screenshot context and native-language review. Edit
`messages/{ar,en}/{common,screens,settings,dev}.json`. New keys land in both languages. Preserve
`{{placeholders}}`, meaningful values and namespace parity. Run `pnpm i18n:check` and the gate.
Translation covers UI only, never Quran text or source notes.

For an approved v2 language, copy every namespace to `messages/<lang>/`, translate fully, add
`languageNames` entries everywhere, register imports/resources in `src/i18n/index.ts`, update
`src/i18n/languages.ts` for supported codes, RTL, device matching and numeral locale. Check type
declarations, settings picker, font coverage, Android locale config and fallback tests. Exercise cold
start, switch/reload guard, truncation, long strings and both directions. The parity script discovers
directories but cannot register a locale or judge translations. Review plural rules before adding languages
with different forms. Revisit Weblate or Crowdin only when recurring non-Git contributors justify it.
Pilot one service with reviewed PR exports, preserved placeholders and no automatic merges.

## 4. Intake, safety and accuracy

No local community files or templates were present alongside `.github/workflows/ci.yml`. Check the
owner account's inherited defaults and [GitHub community profile](https://docs.github.com/en/communities/setting-up-your-project-for-healthy-contributions/about-community-profiles-for-public-repositories)
after push. Prefer project-specific instructions in the root. Keep reports possible in Arabic or English.

- **CODE_OF_CONDUCT.md** — adopt [Contributor Covenant 2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/)
  with attribution, scope, reporting, confidentiality and proportionate enforcement. **[Hazem]** supply
  a monitored private contact and a fallback for complaints involving the maintainer. No placeholder
  inbox. Add community guidance on respectful references, no sectarian attacks, no religious rulings
  and discussion grounded in the selected Hafs edition.
- **SECURITY.md** — support current main during preview and latest stable after launch. **[Hazem]**
  enable and test [private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).
  Give the Security → Report a vulnerability path and working private fallback. Request version, impact,
  synthetic reproduction and affected backup/import or dependency paths. Never solicit real profiles,
  backup files, tokens or keys. Aim to acknowledge within seven days if sustainable, coordinate patch,
  advisory and disclosure, avoid guaranteed fix times. Route ordinary accuracy issues separately.
- **[Issue forms](https://docs.github.com/en/communities/using-templates-to-encourage-useful-issues-and-pull-requests/configuring-issue-templates-for-your-repository)**
  under `.github/ISSUE_TEMPLATE/`. Give short bilingual prompts, allow “unknown” for data versions
  before About exists, discourage personal attachments and provide a low-friction fallback.

| File                          | Outline                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `quran-data.yml`              | First choice “Quran text or data error / خطأ في النص القرآني أو البيانات”. Category (text, diacritics, marker, shaping, segmentation, boundary, similar-ayah link or note), surah:ayah and word position, related reference, screen, observed vs expected, authoritative edition/link if known, build, data version, device/Android, UI language, font size and optional redacted crop. No requirement to transcribe scripture or propose replacement text. Apply `quran-data` and `needs-triage`. |
| `bug.yml`                     | Steps, expected/actual, build source, version, Android/device, language, direction, theme, reproducibility, redacted evidence. Redirect accuracy and security at the top.                                                                                                                                                                                                                                                                                                                          |
| `feature.yml`                 | Listener/reciter problem, example, current workaround, roadmap overlap, privacy/offline impact.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `config.yml`                  | Link private security reporting, conduct contact instructions and contribution guide. Keep blank issues for translation and accessibility suggestions while volume is low.                                                                                                                                                                                                                                                                                                                         |
| `../PULL_REQUEST_TEMPLATE.md` | Linked issue, why, scope, gate output or checks skipped with reason, affected locales and screenshots, tests, privacy/backup impact, third-party rights declaration, accuracy review evidence if applicable, changelog note.                                                                                                                                                                                                                                                                       |

### Proposed docs/QURAN-REVIEW.md

1. **Anyone may report.** Triage promptly ahead of features. Compare displayed output with stored bytes,
   the approved source version and an independent authoritative Hafs reference. Classify data versus
   rendering versus editorial notes. Record references, device and finding, including known segmentation
   differences in DATA-SOURCES. Preserve respectful discussion and distinguish editorial hints from Quran.
2. **Limit changes.** Contributors may submit reproductions, tests and pipeline fixes. Only Hazem or an
   explicitly delegated data steward prepares source refreshes, font changes or frozen checksum updates
   in isolated `data:` PRs. Never accept hand-corrected scripture, manually patched SQLite or a bot refresh.
   Refer upstream defects to the publisher. Keep affected releases on hold until resolved.
3. **Require evidence.** Include rights, old/new versions and hashes, reproducible commands, changed
   verse/word IDs, boundary and mapping diffs, reason for any checksum change and migration impact.
   Rebuild twice, compare frozen digest independently, enforce 114 surahs, 6,236 ayat and end markers,
   77,429 words, ordered boundaries, font coverage, Quranpedia mapping and P1 verification. Test 2:181
   (embedded space), waqf signs, basmala exceptions, known joins/splits and old mark snapshots.
4. **Protect display.** A-1…A-6 forbid normalizing, trimming, splitting on whitespace or reconstructing
   display text. Preserve end markers and digits verbatim. Keep Quran font bytes unchanged and exclusive
   to Quran, use UI fonts for notes. Inspect on-device Arabic and English rendering at multiple sizes,
   including selection and marks. Preserve `quran_data_version` and `text_snapshot`.
5. **Two people for sensitive changes.** Hazem owns merge and release. Require a second, independent
   reviewer competent in Hafs orthography for changes affecting text, font, rendering or verse mapping,
   and an Arabic subject reviewer for curated meaning. Record their comparison and approval against
   the final diff in the PR. Re-review changed evidence. With no qualified reviewer, defer the change.
   This manual policy also applies to owner PRs. CI cannot certify correctness.
6. **If shipped**, identify affected builds, pause rollout, post a scoped warning with references, revert
   to the last verified dataset or fix the renderer, retest historical marks, ship a higher versionCode
   and link the corrected release in the report and changelog. Handle any private data exposure privately.

## 5. GitHub operations for one maintainer

| Gap or choice      | Recommendation and reason                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Triage and support | **[Hazem]** enable Issues, create labels before forms. Reuse `bug`, `enhancement`, `documentation`, `help wanted`, `good first issue`. Add `needs-triage`, `quran-data`, `release-blocker`, `i18n`, `rtl`, `dependencies`. Review accuracy notifications promptly and other reports weekly. Seed one reproducible easy task. Leave Discussions off until repeat Q&A warrants a moderated Arabic/English space.                                                                                                                                                                                                                                                                                      |
| Ownership          | Add `.github/CODEOWNERS` with `@hazemelraffiee` for `/data/`, `/assets/data/`, `/assets/fonts/`, `/scripts/data/`, `/src/dev/spike/`, `/src/data/`, rendering paths as introduced, `/plugins/` and `/.github/`. Include verification scripts and source docs. [CODEOWNERS](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners) routes reviews to writers. It cannot grant an independent review or restrict authors. Avoid a catch-all notification on every translation.                                                                                                                                        |
| Main branch        | After CI reports on a PR, **[Hazem]** set a [main ruleset](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) requiring a PR, zero required approvals, observed `gate` check from Actions, resolved conversations, blocked force pushes/deletion. Test an owner PR and a failing PR. Avoid mandatory code-owner approval while solo. Apply to owner, document emergency bypass and follow-up. Amend CLAUDE's direct-main workflow and log the change before enforcement. Add data checks as required once stable.                                                                                     |
| CI and updates     | Current read-only CI runs the JS gate steps on main and PRs, without native build or data verification yet. Keep fork runs unprivileged, no signing secrets or privileged checkout of PR code. Pin actions to reviewed full SHAs with version comments. **[Hazem]** enable alerts and security updates. Add `.github/dependabot.yml` for monthly GitHub Actions updates and npm ecosystem at root for [pnpm 10](https://docs.github.com/en/code-security/reference/supply-chain-security/supported-ecosystems-and-repositories). Start with npm security updates only (`open-pull-requests-limit: 0` for version updates). Avoid a second Renovate bot. Review security PRs promptly, no automerge. |
| Expo compatibility | Keep exact manifest versions and committed lockfile. Monthly manual review of routine bumps. One stable SDK step per PR following [Expo's guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/), align React, RN, Metro and Expo peers together, inspect any `--fix` changes and restore exact pins. Require frozen install, `npx expo install --check`, gate, clean prebuild, device smoke and DECISIONS entry. Apply equivalent checks to bot changes.                                                                                                                                                                                                                           |
| Discovery          | **[Hazem]** set About to “Offline Android notebook for Quran memorization rounds · دفتر الحفظ للتسميع والمراجعة”. Topics `quran`, `hifz`, `tasmee`, `arabic`, `rtl`, `android`, `react-native`, `expo`, `typescript`, `offline-first`. Link Play when live. P6 upload a [1280 × 640 preview under 1 MB](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview) with final icon, bilingual name and sanitized screenshot. Check crop.                                                                                                                                                |
| Funding            | Omit `.github/FUNDING.yml` now and check any inherited Sponsor button. Donations could support maintenance, but no account or funding goal is established. Later **[Hazem]** may opt into verified GitHub Sponsors after checking source terms. Keep it voluntary, repo-only and independent of features and access.                                                                                                                                                                                                                                                                                                                                                                                |

## 6. P5 and P6 release path

**Privacy.** [PRIVACY.md](../PRIVACY.md) exists but the Arabic summary omits parts of English, the
contact is a public issue queue and some capabilities are still planned. At P5 reconcile both languages
with verified production behavior, developer identity, private contact, retention/deletion, user exports,
OS backup/restore and copies outside the app. Inspect merged permissions, dependencies and actual traffic.
Match About, Play Data safety and the [Play policy](https://support.google.com/googleplay/android-developer/answer/10144311).
Never require someone to post personal details publicly.

**[Hazem]** enable Pages with GitHub Actions. Use
[custom deployment](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
in `.github/workflows/privacy-pages.yml` on trusted main changes or manual dispatch. Render the root
Markdown into a minimal artifact containing only `privacy/index.html`, with language/direction markup,
no tracking or external assets. Limit Pages write and OIDC permissions to deployment. Test
`https://hazemelraffiee.github.io/memo-daftar/privacy/` signed out on mobile for HTTPS 200, readable
Arabic, no login, editing controls, PDF or geographic restriction. Publish before submission, link from
Play and About (external browser), keep offline policy text and check the URL after changes.

**Versioning and distribution.** [RELEASE](RELEASE.md) already distinguishes debug-signed APKs from a
future upload-signed AAB. Start `CHANGELOG.md` with Unreleased, then dated `vX.Y.Z` sections for Added,
Changed, Fixed, Security and Data, including source versions, corrections and backup compatibility.
Use 0.x previews, 1.0.0 for first stable, patch fixes, minor compatible features and major breaking
changes. Keep `package.json` and `app.config.ts` versions aligned, increment Android versionCode for
each upload even on retries. Record tag, commit, versionCode and data digest together.

1. P6 start with a manual checklist. From a reviewed clean commit run gate, data checks, Maestro, latency,
   restore, RTL/LTR, credits and permissions review. Ensure dev flags and fixture content are absent.
   Build signed AAB locally with external upload key and tested plugin. **[Hazem]** control Play account,
   final name, signing, key backup, internal/closed testing and rollout.
2. Tag the exact accepted commit, verify tag/version and green CI, draft a source-only GitHub Release
   from the changelog with Play link and known issues. Publish when available, label previews explicitly.
   Later automate drafts only via `.github/workflows/release.yml` on protected version tags with minimal
   write permission and trusted commit checks. Keep signing separate.
3. **No GitHub APK by default.** Current release-like APK uses debug signing. Under
   [Play App Signing](https://developer.android.com/studio/publish/app-signing) an upload-key APK
   generally cannot update a Play-signed install. If demand appears, verify a Play-signed universal
   distribution artifact or design a separately identified channel with owner approval. Publish certificate
   fingerprint, SHA-256, ABI coverage and update/backup guidance. Test upgrades without data loss.
   No keys or APKs in Git.

### F-Droid feasibility — investigate later, no listing promise

The [main inclusion policy](https://f-droid.org/en/docs/Inclusion_Policy/) explicitly allows some
redistributable non-functional assets including fonts under more restrictive terms. **KFGQPC is not an
automatic rejection.** Its essential role in correct rendering and the reproduction wording warrant a
written assessment from the publisher and F-Droid. Keep A-3 intact. Plex OFL is a straightforward case.
Tanzil and the reference JSON should stay out of the APK. Quranpedia's attribution terms permit credited
dataset republication, but ask F-Droid how it classifies functional data and derived notes. The unresolved
API redistribution problem in §1 blocks a credible submission independently of the font.

Expo/RN is a build audit, not a categorical exclusion. The policy accommodates official Hermes binaries
and certain FLOSS prebuilts. Verify the actual Gradle release graph, autolinked Expo modules, JS lockfile,
AARs, native libraries and npm install scripts against allowed origins. Remove proprietary dependencies
and check scanner findings. Demonstrate a clean tagged build with OpenJDK, pinned Node/pnpm, local Expo
prebuild, Gradle and reproducible database inputs without EAS, private keys or authenticated data fetches.
Prepare an [fdroiddata recipe](https://f-droid.org/en/docs/Build_Metadata_Reference/) for
`metadata/io.github.hazemelraffiee.memodaftar.yml` outside this repo. Test source build and signing/update
implications before requesting inclusion. Distinguish a build from source from bit-identical reproduction
needed to reuse an upstream signature. Defer if rights, maintenance or safe updates remain unresolved.

## 7. Roadmap insertion

Each step is one focused change with verification. Account work and waiting for rights or reviewers are
separate. P0.5 can be a short parallel documentation milestone without renumbering existing phases.
Use the normal gate, green CI and phase handoff for implementation. Do not mark the publication check
complete merely because the files exist.

| Order | Slot and size                                              | Deliverable and completion check                                                                                                                                                                                                              |
| ----- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | P0 before publication · 1 audit step, remediation separate | **[Hazem]** resolve §1, review history, authorship, secrets, screenshots and notices. Record source decisions in `docs/DATA-SOURCES.md` and `docs/DECISIONS.md`. A clean clone contains only cleared material and passes the gate.            |
| 2     | P0.5 · 1 step                                              | Rewrite `README.md` per §2 and add `CONTRIBUTING.md` per §3. Separate host commands in the named docs/scripts. Verify a fresh fork through Metro without owner tooling and inspect GitHub RTL rendering.                                      |
| 3     | P0.5 · 1 step                                              | Add `CODE_OF_CONDUCT.md`, `SECURITY.md`, `docs/QURAN-REVIEW.md`, forms and PR template per §4. **[Hazem]** confirm contacts, labels and reporting. Preview forms and walk through a synthetic accuracy report and private route.              |
| 4     | P0.5 · 1 step                                              | Add CODEOWNERS and Dependabot config, harden CI, reconcile main workflow. **[Hazem]** set metadata and rules per §5. Verify review routing, required check and community profile. Record results in `docs/handoff/P0.5.md`.                   |
| 5     | P1 · 1 step within pipeline work                           | Implement rights ledger, notices and review evidence, add data checks to `.github/workflows/ci.yml`. Prove a wrong checksum fails and verified rebuild passes.                                                                                |
| 6     | P3–P4 · 1 step                                             | Capture the real flow, update README gallery/status and verify assets on narrow screens in both directions.                                                                                                                                   |
| 7     | P5 · 2 steps                                               | First audit About, translations, notices and `PRIVACY.md` against the release build. Then deploy and test Pages per §6 with **[Hazem]**.                                                                                                      |
| 8     | P6 · 2 steps                                               | First complete `CHANGELOG.md`, `docs/RELEASE.md` and version checks, rehearse a release. Then **[Hazem]** publish approved Play build, matching tag/notes, final README assets and `docs/media/social-preview.png`. Verify every public link. |
| 9     | Later · 1 investigation per confirmed need                 | F-Droid feasibility first if requested, then assess independent APK demand, draft automation, translation service, Discussions or funding individually. Record go/no-go before adding maintenance work.                                       |

## 8. Decisions for Hazem

| Question                                                                              | Recommended default                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Can we document rights to the legacy API fixture, word data and offline distribution? | Treat them as uncleared. Hold affected publication and use an independently licensed source unless a specific grant is established. Approve any history or contract change explicitly.                              |
| Who receives private reports and handles conflicts?                                   | Monitored project alias for conduct/privacy and security fallback, GitHub private reporting for vulnerabilities, named trusted alternate for complaints about the owner. Never infer consent from Git author email. |
| Who can independently verify sensitive changes?                                       | Nominate a Hafs-competent reviewer and Arabic reviewer before P1 acceptance. One qualified person may cover both roles independently of the author. Defer sensitive merges until available.                         |
| Should owner commits also go through PRs?                                             | Yes after P0. Require green CI with zero blanket approvals and specific human evidence for sensitive work.                                                                                                          |
| Which distribution and support channels should launch?                                | Play plus GitHub source releases, Issues and a Pages privacy URL. Keep APK, F-Droid, Discussions and Sponsors off until justified.                                                                                  |

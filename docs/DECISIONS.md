# Decisions log

Running log: date · decision · why. Newest phase at the bottom. D-ids are defined in [PLAN.md](PLAN.md) §2; this
log records their origin and every smaller decision, including deliberate differences from BRIEF.md.

## 2026-12-15 — Interview (owner) → D-01…D-15

D-01…D-15 come from the owner interview recorded in BRIEF.md §2 and are carried unchanged into PLAN.md. MIT
(D-03) was the planner's default; the owner did not change it before the first push.

## 2026-12-15 — P0 infrastructure

| #     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Why                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| P0-01 | **Expo SDK 58** (`expo` 58.1.3, RN 0.88.2, React 19.3.0) — recorded as D-16.                                                                                                                                                                                                                                                                                                                                                                                                                              | npm `latest` on 2026-12-15; SDK 59 is only on `next` (beta).                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| P0-02 | **pnpm 10.34.10** pinned in `packageManager`, not pnpm 12.                                                                                                                                                                                                                                                                                                                                                                                                                                                | pnpm 12.29 ships as a native binary that corepack 0.32 (bundled with Node 22.16) cannot run (`Cannot find module …/pnpm.cjs`). Revisit when Node/corepack is upgraded. corepack shims installed to `~/.local/bin`.                                                                                                                                                                                                                                                                                                                   |
| P0-03 | `.npmrc`: `node-linker=hoisted`, `save-exact=true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Expo docs still recommend hoisted for RN with pnpm; exact pins per brief.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| P0-04 | **ESLint 9.39.5** (not 10).                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | eslint-plugin-react (via eslint-config-expo) does not support ESLint 10 yet.                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| P0-05 | Physical-direction ban implemented with `no-restricted-syntax` selectors on style object keys and `textAlign`/`writingDirection` values, scoped to `src/**`.                                                                                                                                                                                                                                                                                                                                              | No maintained plugin covers RN logical props; selectors are simple and verified with a probe file (5/5 expected errors).                                                                                                                                                                                                                                                                                                                                                                                                             |
| P0-06 | `react/jsx-no-literals` (`noStrings`, `ignoreProps`) for "no literals in JSX"; off in tests.                                                                                                                                                                                                                                                                                                                                                                                                              | Brief §9. Props (testIDs, style names) are not user-visible text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| P0-07 | **UI font = IBM Plex Sans Arabic only** (4 weights); no separate IBM Plex Sans for Latin.                                                                                                                                                                                                                                                                                                                                                                                                                 | The Arabic family already covers Latin (1,032 code points incl. A–Z, a–z); one family keeps the APK smaller and metrics consistent. Brief said "+ its Latin companion".                                                                                                                                                                                                                                                                                                                                                              |
| P0-08 | Plex TTFs taken from npm `@expo-google-fonts/ibm-plex-sans-arabic@0.4.2` (Google Fonts v15), OFL text from IBM/plex.                                                                                                                                                                                                                                                                                                                                                                                      | Reproducible source with known versions; same OFL font.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P0-09 | Fonts selected by `fontFamily` per weight, never `fontWeight`.                                                                                                                                                                                                                                                                                                                                                                                                                                            | expo-font's config plugin registers one Android family per file; `fontWeight` would trigger synthetic bold.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| P0-10 | RTL reload uses **`reloadAppAsync()` from `expo`** (not expo-updates `reloadAsync`/`DevSettings.reload`).                                                                                                                                                                                                                                                                                                                                                                                                 | Available in SDK 58 core, works in dev and release, no expo-updates dependency (we ship no OTA updates). Brief §5 named the other two.                                                                                                                                                                                                                                                                                                                                                                                               |
| P0-11 | One-shot `rtl_reload_guard` setting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Prevents an endless reload loop if the platform refuses the direction change.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| P0-12 | **`setting` table in `user.db` created in P0** (`src/settings/store.ts`, sync expo-sqlite API).                                                                                                                                                                                                                                                                                                                                                                                                           | Language and theme must persist from the skeleton on; drizzle (P2) adopts the table with `CREATE TABLE IF NOT EXISTS`.                                                                                                                                                                                                                                                                                                                                                                                                               |
| P0-13 | `expo-localization` plugin with `supportsRTL: true`; **`supportedLocales` not set yet**.                                                                                                                                                                                                                                                                                                                                                                                                                  | `supportedLocales` turns on Android's per-app language setting, which would compete with the in-app language setting and the reload logic. Decide in P5 (option: drive the in-app setting from the OS one).                                                                                                                                                                                                                                                                                                                          |
| P0-14 | Splash configured through the `expo-splash-screen` plugin.                                                                                                                                                                                                                                                                                                                                                                                                                                                | SDK 58 removed `splash` from ExpoConfig.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| P0-15 | Application id `io.github.hazemelraffiee.memodaftar`, scheme `memodaftar` — recorded as D-17.                                                                                                                                                                                                                                                                                                                                                                                                             | Brief §5; reverse-DNS the owner controls.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| P0-16 | Launcher name is "Memo Daftar" in every locale for now.                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Localizing the Android `app_name` needs a small config plugin (`values-ar/strings.xml`); scheduled for P5 i18n polish. Brief §12 asked for "Memo Daftar"/"دفتر الحفظ"; the Arabic name appears in-app.                                                                                                                                                                                                                                                                                                                               |
| P0-17 | Backup rules plugin includes `SQLite/user.db` + `user.db-wal`, excludes `-shm` and all `quran.db*`. Paths assume expo-sqlite's default directory (`files/SQLite`). WAL checkpoint before backup is P5.                                                                                                                                                                                                                                                                                                    | Brief R-51; restoring a db without its WAL could lose recent writes, so the WAL travels with it until the checkpoint logic exists.                                                                                                                                                                                                                                                                                                                                                                                                   |
| P0-18 | `@react-native/metro-config` pinned to 0.88.2, `react-dom` to 19.3.0.                                                                                                                                                                                                                                                                                                                                                                                                                                     | Newer versions declared unmet peers against RN 0.88.2 / React 19.3.0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| P0-19 | TypeScript 6.0.3 with `"types": ["jest","node"]`, `noUncheckedIndexedAccess`, path aliases `@/*` and `@messages/*`.                                                                                                                                                                                                                                                                                                                                                                                       | TS 6 no longer auto-includes all `@types`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| P0-20 | Placeholder brand: green tile `#1F5F4A`, gold spine `#C9A227`, «د» in Plex Bold, generated by `scripts/brand/make-placeholder-icons.py`.                                                                                                                                                                                                                                                                                                                                                                  | Real brand is P6; placeholders keep prebuild valid.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| P0-21 | Mistake-type colors = Okabe–Ito (+ `#7A5195` purple for `mutashabih`), glyphs ● ■ ▲ ◆ ★ ≈ ⇄.                                                                                                                                                                                                                                                                                                                                                                                                              | CVD-safe palette; glyphs make meaning independent of color (R-29 notes). A contrast/CVD script follows in P5.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| P0-22 | Spike fixture = **juz' 1** profile (148 ayat, 2,522 words, longest ayah 74). Measured locally on quran.com v4 data (gitignored); fresh clones get a synthetic stand-in of the same shape. Amended by P0-28.                                                                                                                                                                                                                                                                                               | Closest to the brief's "~2,600 words" (juz' 30 has 2,308 words but very short ayat; juz' 1 has long ones, the harder case).                                                                                                                                                                                                                                                                                                                                                                                                          |
| P0-23 | Machine change: `~/.config/code-web/jobs.json` sets the cw-job memory reserve to **2G** (was 6G default).                                                                                                                                                                                                                                                                                                                                                                                                 | With the default every job waited for memory on this 7.6 GB box. Approved by the owner in the P0 chat.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| P0-24 | Git author is the machine's global identity ("Teknora-Shared <info@teknora.de>"); not changed per repo.                                                                                                                                                                                                                                                                                                                                                                                                   | Left as configured; the owner can set a repo-local identity and rewrite before wider promotion if wanted.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| P0-25 | Debug/release APKs are built locally with `scripts/build-apk.sh` (prebuild + Gradle, `-Xmx2g`, 2 workers, Kotlin in-process, one ABI). No EAS.                                                                                                                                                                                                                                                                                                                                                            | Fits in the box's memory; EAS needs the owner's account and is the documented fallback.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| P0-26 | `mark.quran_data_version` is stored per mark in addition to `round.quran_data_version`.                                                                                                                                                                                                                                                                                                                                                                                                                   | PLAN A-5: a mark's snapshot must name its own data version (rounds can be edited later, after a data update). Brief §7 had it on `round` only.                                                                                                                                                                                                                                                                                                                                                                                       |
| P0-27 | Emulator automation in P0 uses adb + uiautomator scripts (`scripts/emu/`); Maestro is installed in P3.                                                                                                                                                                                                                                                                                                                                                                                                    | Enough for screenshots and the spike; avoids a new toolchain before there are real flows.                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| P0-28 | **No quran.com API data in the repo or the app.** The spike fixture is local-only (`.gitignore`, deleted after measuring; `ensure-fixture.mjs` writes a synthetic stand-in on postinstall). The unpushed local history was rewritten so the fixture never reaches GitHub. **P1 primary source = KFGQPC `hafsData_v2-0`** (Tanzil stays a cross-check), subject to recording KFGQPC's redistribution terms first. About/README drop the quran.com credit; Home's 1:2 sample is KFGQPC `aya_text` verbatim. | The Quran Foundation developer terms (updated 2026-11-20) count API content in a public repo as redistribution and forbid offline copies built from API responses (found by the open-source review, verified 2026-12-15). Owner chose "local-only + rewrite" and "KFGQPC data" on 2026-12-15. KFGQPC is the font's own publisher and encoding: the v2.2 font covers all its code points, while quran.com's `text_qpc_hafs` differs from it in mark order in 8 of 148 juz' 1 ayat. Changes BRIEF §6 (data sources), not a D-decision. |
| P0-29 | cw-job on this server has no `emulator` token (only `cpu`, `studio`, `tts-model`). Emulator sessions run with `--token cpu=x`, which already makes them exclusive.                                                                                                                                                                                                                                                                                                                                        | The brief and the first docs assumed `--token emulator=x`; the scheduler rejects it.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## 2026-12-15 — P0 rendering spike → D-18

Setup: `src/dev/spike` with real juz' 1 text (148 ayat, 2,522 words, KFGQPC Hafs font). The text came from a local-only
fixture that is never committed (P0-28). Release APK (x86_64), AVD `car-emu-phone`, 1080×2400 with a **software GPU**.
Driven by `scripts/emu/steps-spike.sh`. Runs 2026-12-15 (d0e60833, 3f411986).

| Measure (release build)           | FlashList v2                     | FlatList                           |
| --------------------------------- | -------------------------------- | ---------------------------------- |
| First render                      | 668 / 1149 ms                    | 158 / 103 ms                       |
| Tap → word selected (n)           | p50 18 · p95 66 · max 66 ms (13) | p50 93 · p95 102 · max 102 ms (5)  |
| Tap → mark drawn (n)              | p50 33 · p95 57 · max 57 ms (13) | p50 166 · p95 185 · max 185 ms (5) |
| JS fps while scrolling            | 6 / 26                           | 13 / 16                            |
| UI frame time p50 / p90 (gfxinfo) | 150 / 200 ms                     | 133 / 200 ms                       |

**Decision: D-18 confirmed unchanged.** FlashList v2 with ayah blocks: one `<Text>` per ayah, nested pressable word
`<Text>`s, marks drawn as a per-type background tint plus a glyph badge.

- **Tap → mark is the interaction that matters.** FlashList stays well under the 100 ms target (max 57 ms). FlatList
  went over it in the second run (p50 166 ms) because it keeps more mounted rows that re-render on a mark.
- **Rendering on Android:**
  - Nested word `<Text>`s keep Arabic shaping and ayah wrapping intact.
  - Long ayat wrap naturally.
  - The ayah-end ornament renders.
- **Mark styles (screenshots `spike-1…3`):**
  - Tint + badge is clearly readable, and the badge shows the type without relying on colour.
  - Tint alone loses the type.
  - The underline is a hairline that is hard to see, and its colour cannot be set on Android.
- **Caveats:**
  - FlatList's first render is faster (it mounts fewer rows at first). FlashList's 0.7–1.1 s is acceptable for opening
    a passage, but **P1 re-measures it on a real phone**. If it stays above ~1 s there, render the first screen with
    `initialNumToRender`-style sizing first, or split long passages.
  - Absolute frame times are dominated by the emulator's software GPU (GPU p50 4950 ms, ~98% janky frames in both
    lists). They say nothing about a real device. The scroll numbers are only comparable between the two lists, and
    even then they are noisy (6 vs 26 fps across runs).
  - Sample sizes are small (an emulator automation run). A real-device check of tap latency and scrolling is in the P1
    acceptance list.

## 2026-12-15 — Hazem’s post-P0 interview

[Next steps](handoff/NEXT-STEPS.md) supersede the sequence in the P0 handoff and the conflicting proposals in
OPEN-SOURCE-PLAN. PLAN remains binding. **No D-decision changed.**

### Execution and ownership

- Run P0.5 and P1 in parallel as **two attended chains of focused chats**. Use separate worktrees and coordinate
  shared files. Routine green changes can merge without a phase review. Pause before sensitive changes, source
  approvals, account settings, payments or changes to D-decisions. Keep phase handoffs, local gates and CI.
- Hazem initially reviews agent changes affecting Hafs text, segmentation, mapping, rendering, fonts, checksums
  and Arabic notes. Record his comparison and approval on the final diff. Defer the independent second-person
  requirement in OPEN-SOURCE-PLAN §4 until a qualified reviewer is available. No reviewer has been named.
- Use local builds. No new accounts or spending authorized. EAS remains optional. Play enrollment, final name
  and signing stay in P6.
- From this commit use repo-local Hazem Elraffiee <16277571+hazemelraffiee@users.noreply.github.com> (P0-24).
  Leave published authorship and global Git settings unchanged. With Hazem’s approval, deleted the local
  `backup/pre-p0-28` ref after verifying origin had only `main` at local `35d5b1e` and neither the fixture path
  nor its blob was reachable from that tip. This was branch deletion only. Never publish the old history.

### P0.5 decisions

- Hazem will supply a tested project alias for security fallback, privacy and conduct, plus a consenting independent
  alternate for complaints involving him. Both are pending. Do not infer consent from Git email or publish placeholders.
  Use GitHub private vulnerability reporting once enabled and tested.
- At inspection, Issues was on, Discussions off, no topics or rulesets were present, main was unprotected and
  private reporting and Dependabot security updates were off. The attended P0.5 agent will show the proposed
  settings to Hazem, obtain his review and Browser Access as needed, then apply and verify. Enable private reporting,
  Dependabot alerts and security updates without dependency automerge.
- Keep existing labels and add `needs-triage`, `quran-data`, `release-blocker`, `i18n`, `rtl`, `dependencies`.
  About will read “Offline Android notebook for Quran memorization rounds · دفتر الحفظ للتسميع والمراجعة”.
  Topics are `quran`, `hifz`, `tasmee`, `arabic`, `rtl`, `android`, `react-native`, `expo`, `typescript`, `offline-first`.
- After this direct docs push, move to PRs including owner changes. Observe Actions `gate` on a PR and update
  CLAUDE.md before enforcement. Require that check and resolved conversations, zero blanket approvals, no force
  pushes or branch deletion. Test both passing and failing PRs. Sensitive review remains manual.

### P1 decisions and evidence

- **Full scope, separate approval per source.** Implement tooling with synthetic inputs while investigating
  explicitly licensed Hafs alternatives. Before any real data enters public Git (including PRs), record terms
  and obtain Hazem’s approval for its specific uses and accuracy. Quranpedia can proceed independently.
  Combined outputs require clearance of every input. No runtime download, API fixture or private predecessor code.
- **KFGQPC hafsData v2.0 is not approved.** The [publisher’s developer section](https://qurancomplex.gov.sa/#apps)
  describes application use and lists JSON and SQL, with the platform marked “coming soon”. The package review
  in DATA-SOURCES found a changelog only. No explicit grant was verified for raw redistribution in Git or forks,
  offline database distribution, transformation into word indexes or derived outputs. Required attribution is
  unresolved. Credit the publisher and preserve provenance, but do not infer permission from credit, a mirror or
  the separate font EULA. Include screenshots and excerpts in the review. Remove the existing Home 1:2 sample
  in P0.5 pending clearance, with ordinary UI copy and no history rewrite.
- [Tanzil’s text terms](https://tanzil.net/docs/Text_License) allow verbatim distribution, prohibit text changes
  and require source credit, link and copyright notice. Evaluate [Uthmani encoding](https://tanzil.net/docs/Uthmani),
  marker fidelity, font coverage and derived uses before proposing a switch. Tanzil remains a cross-check.
  D-15 still specifies KFGQPC. A substitute needs an explicit owner decision and contract review.
- [Quranpedia’s 2026-12-12 license](https://quranpedia.net/dumps/LICENSE.md) allows free in-app use. Downloadable
  republication, even partial, requires a Quranpedia.net link and dump version. Keep copies current, check
  exclusions and third-party fields, retain credits alongside exports and follow DATA-SOURCES §3.
- **Emulators only.** This supersedes the P0 spike’s planned P1 phone run. Compare release first render, scroll
  and selection/mark latency for regressions. Software GPU timings cannot establish device performance.
  Keep D-18 and R-29. Continue development with the mid-range phone < 100 ms criterion explicitly open in P3.

### 2026-12-15 — P1 source review with Hazem

- Keep D-15 and A-1…A-6. No real Hafs publication. KFGQPC rights remain unresolved. Hazem authorized
  Tanzil terms acceptance and download for local comparison only. Quranpedia Mushaf 1 is also excluded.
  Use synthetic inputs. See [measurements and terms](DATA-SOURCES.md#contract-review--2026-12-15).
- Quranpedia similar 2026-12-12 only: prepare a credited notes and references extract for Git and offline use.
  Hazem must review accuracy and the final diff before publication. No raw dump, nested text, media,
  standalone excerpts, screenshots or exports approved. This review PR contains documentation only.

### 2026-12-15 — P1 schema and comparison with Hazem

- Keep A-6 fixed. Hazem chose synthetic examples for all seven disputed joins and splits and comparison
  only for Tanzil metadata. [Independent counts and conflicts](DATA-SOURCES.md#boundary-and-metadata-comparisons--2026-12-15)
  do not authorize any real mapping. Stop real builds pending rights, reconciliation and accuracy review.
- Replace retired API token fields with intact `aya_text` and reviewed UTF-8 byte ranges bound to each
  ayah digest. Keep the final glyph as `end_text` for lookup. Preserve separators inside mark snapshots
  using a JSON array of per-ayah source slices. No existing marks or released database require migration.

### 2026-12-15 — P1 synthetic pipeline

- Pin sql.js 1.13.0 (WASM), tsx 4.20.6, opentype.js 1.3.4 and parse5 7.3.0 as development tools.
  Use the synthetic revision date at UTC midnight for `built_at`. Only the artificial corpus can build.
  No real data version, checksum or mapping is approved.
- Hazem chose to include **every** ID in the 32 Quranpedia ranges for the private candidate.
  The pinned dump passed structural checks after formatting. Its 2,102 headings, 4,307 entries and
  1,349 groups reference 2,123 distinct IDs. Final mapping and note review remain pending.
- Keep 0.6 for synthetic similarity. Against 753 constructed pairs, 0.5 found 659 plus all 100
  distractors, 0.6 found 565 without distractors, and 0.7 found 377 without distractors.
  Checked synthetic pairs starting at gids 1, 11, 13, 15 and 1507. The cutoff retained 8/13
  shared tokens and rejected 7/13. Repeat tuning and sample review on cleared inputs before release.

### 2026-12-15 — P1 synthetic integration

- Freeze only the synthetic file digest. Both verifiers check it independently of the row checks.
  The build cannot update the pin. A real release will require its own provenance, review and digest.
- Use an explicit developer asset flag, a version check and a dedicated SQLite connection with
  `PRAGMA query_only=ON` for the count probe. Expo SQLite 58.0.19 has no read-only open option.
  Close the connection before replacing a stale copy. Keep the fixture out of ordinary bundles.
  No schema migration, user records, real mapping or change to D-15, D-18 or A-6.

### 2026-12-15 — Delegated review of P1 integration

Under Hazem’s delegation, the orchestrator reviewed synthetic-only commit `8953b42`, confirmed
diff SHA-256 `5263e641d1767d2b4896fd2b5011a4c988efc7fd790d739fec7fc737cd4fe7aa` and verified both
local builds against the frozen digest. The orchestrator approved a topic PR and merge after green CI.
P1 can merge first. P0.5 step 3 owns the four data checks listed in the [handoff](handoff/P1.md#integration-status).
This decision covers no real source, mapping or release checksum.

### 2026-12-15 — P0.5 reporting under delegated authority

- The orchestrator, acting under Hazem’s delegation, approved publication with GitHub private
  vulnerability reporting for security. The reporting setting and all six agreed labels were verified
  before activating forms. Numbered filenames put accuracy first in the issue chooser.
- Defer the monitored project alias and consenting independent alternate. Neither is confirmed.
  GitHub’s Report abuse route covers platform violations only. There is no private project channel
  for other conduct complaints. Revisit these gaps before claiming full contact coverage.
- Remove the obsolete Home sample reference from the LICENSE appendix. Terms are unchanged.
  These decisions do not change the interim accuracy review requirements or authorize real data.

### 2026-12-15 — P0.5 CI and repository settings

The orchestrator approved the [agreed settings](#p05-decisions) under Hazem’s delegation.
Use PRs for everyone, including Hazem. Bind the required check to GitHub Actions, with no bypass
actors or required approvals. Keep sensitive review manual. Test a deliberate CI failure on a
disposable PR, close it unmerged and verify a passing owner PR.

Pin reviewed upstream Actions releases by commit, discard checkout credentials and restore only
the matching lockfile cache. Run the four synthetic checks from P1 in the existing read-only gate.
Review Actions updates monthly and npm security PRs promptly. Review routine Expo upgrades manually
per [the maintenance plan](OPEN-SOURCE-PLAN.md#5-github-operations-for-one-maintainer). No automerge.

### 2026-12-16 — P2 user storage

- Pin drizzle-orm 0.45.4 and drizzle-kit 0.31.11 with expo-sqlite 58.0.19. Bundle the journal and SQL
  with Drizzle’s Node reader at generation time. Its synchronous SQLite dialect and Expo session finish
  migration before the first language lookup. The initial generated SQL adds `IF NOT EXISTS` only to
  `setting` before first commit. A conflicting new table should fail and roll back.
- Use uuid 14.0.3 with expo-crypto 58.0.9 random bytes. IDs order by millisecond with random ties.
  Use Node’s built-in SQLite for Jest to exercise file-backed migrations without another native dependency.
- Enforce round ownership with a composite passage key and index history by passage and profile.
  Validate inclusive bounds, count, stable mark types, link eligibility and nonempty snapshot arrays
  in SQLite. The caller supplies the verbatim strings and their data version.

### 2026-12-16 — P2 round recovery

- Keep selection, edit mode, a revision counter and an undo cursor in a local session row. Store one
  reversible change per edit so a tap or timer checkpoint never rewrites the history. Keep history
  through review and restart. A new edit drops the redo suffix. An immediate link choice updates
  the add so one undo removes both. A later change to an older mark is reversible separately.
- A marked word is selectable and its covering marks are available for removal. Keep the first
  tap as anchor, move the other endpoint on subsequent taps and clear on either selected endpoint.
- Editing a finished round leaves duration and completion intact. Explicit resume reserves the
  profile's active slot and restarts timing. Persist elapsed time on every action. Reopen paused
  so downtime is excluded. Sudden process loss can cost the interval since the last checkpoint.
- Keep the manual v1 backup contract unchanged. Local editing history follows its round on device
  and is removed by cascading deletion. Restored canonical rows start without a local session.

### 2026-12-16 — P2 passage analysis

- Count finished rounds by start time, breaking ties by ID. Reviews compare with the immediately
  preceding finished round of the same passage. Signed differences are current minus previous.
  Count each mark once for trend, including hidden types. Recents also include active rounds.
- For weakness, use the entire revealed interval across passages of the profile. A clean covering
  round ages a hit, an unrelated round does nothing and overlapping marks give one hit per word.
  Keep positive scores below 0.75 light, 0.75 to below 1.5 medium and 1.5 or higher strong.
  One fresh hit is medium, after three clean coverings it is light, and another hit then makes it strong.
- Estimate range duration at 80 words per minute rounded up to seconds as an initial picker hint.
  All divisions come from the verified ayah rows. No shortcut identity is saved.
- Share the existing comparison-only skeleton with the build. Break ambiguous LCS ties in a
  consistent input order so swapping ayat swaps highlights. Return only positions and common length.

### 2026-12-16 — P2 manual backup and coverage

- Use plain v1 JSON with caller-supplied export metadata. Project known fields on both paths
  so unknown extensions and local session state cannot enter the portable model. Canonicalize
  UUIDv7 case to lowercase before checking uniqueness and references. Preserve row order and
  snapshot strings. Keep the per-mark version independent of the round and export versions.
- Allow only portable settings listed in DATA-MODEL. Keep string values, with positive decimal
  font scales, boolean strings (`true`/`false` or `1`/`0`), unique hidden type IDs encoded as a
  JSON array and a current profile ID present in the file. Ignore device keys on read and write.
- Run coverage with the shared test script so the local gate and GitHub Actions enforce the
  same aggregate domain line threshold. Keep direct Jest available for focused development.

### 2026-12-16 — P3 profiles

- A new profile becomes current. Restoring one keeps the current selection. Archiving or deleting
  the current profile selects the oldest remaining active profile (creation time, then ID). Keep
  one active profile. Confirm archive and delete, counting both ongoing and finished rounds for
  deletion. Recheck the target and count in the same transaction as the change.
- Use the existing setting `current_profile_id`. Onboarding keeps a draft name locally only on
  confirmed language reload and clears it on creation. The draft stays outside manual backups.
  Keep profile management independent of passage assets and hide links to unfinished routes.

### 2026-12-16 — P3 synthetic passage preview

- Keep P1’s developer opt-in and frozen asset. Share counts and the query-only connection across
  routes. Show the test label on Home, picker, number wheels and handover. Hide entry on failure
  and redirect unavailable or stale routes home. Ordinary builds need no passage file.
- Start with the first artificial page. Shortcuts and the profile’s ten latest passages fill both
  editable endpoints. Keep the ayah number when changing surah, clamping to its last ayah if needed.
  Preserve reversed endpoints for correction and withhold the estimate and navigation until valid.
- Show a handover preview with edit and Home actions until the listener can start and recover a round.
  Keep selection in the picker and send only profile, version and global endpoints to handover.

### 2026-12-16 — P3 listener and review

- Keep the P1 synthetic opt-in and test label on every round screen. D-18 uses the existing
  byte ranges, including prefix, intervening gaps and suffix from the same row. The synthetic
  source supplies no separate opening text. Never insert an excerpt to simulate it.
- Pin Expo Haptics 58.0.8 and Keep Awake 58.0.4 for SDK 58. Request a light impact after a
  successful addition. Hold awake only while the active listener is focused and foregrounded.
  Checkpoint every five seconds and on blur or background. Sudden process loss can cost the
  interval since the last write. Never count downtime on reopen.
- Show a covering mark’s global word endpoints to distinguish overlapping spans. Persist the
  weak-spot switch locally per round, initially using the default preference. Keep untimed edits
  inside review. Home lists completed rounds newest first so edits are reachable before P4.

### 2026-12-16 — P3 emulator checks

- Keep Maestro local and outside the app dependency graph. Reset only disposable test installations.
  Use native IDs and localized assertions, with two calibrated points for nested word spans.
  Compare two rounds in the same profile across a language reload so history must survive the change.
- Keep screenshots and Maestro diagnostics under ignored artifacts. Use the existing synthetic
  spike for comparison across phases. Its frame callback excludes listener persistence and cannot
  establish phone performance or accuracy.
- Reserve the bottom system inset on scrollable screens. At enlarged font scale the navigation
  gesture bar covered the last line on Home.
- Android still listed the inner native switch after setting accessibility flags. Draw its
  indicator with passive views and keep the checked state on the single 48 dp row. Give marking
  labels more width above 1.2× system font scale to avoid mid-word wraps on the test phone.

### 2026-12-16 — P4 passage history

- Pin react-native-svg 15.16.0 (MIT), matching Expo SDK 58. Use native columns for RTL order,
  scaling labels and exact totals. The chart exposes one localized description with each value.
- Home starts with three passages and can expand to earlier ones. Preview the latest eight
  finished attempts. Keep active-only passages visible with an empty state and Continue on Home.
- Page history eight rounds at a time with a common scale. Plot oldest first in reading order
  and list newest first. Show zero with a baseline and the number. Preserve the history screen
  through review, resume, edits and deletion, even when the last finished attempt is gone.

### 2026-12-16 — P4 weak spots

- Use the highest P2 word level for each tile so a single repeated mistake remains visible.
  Count distinct ayat in finished revealed ranges and show the total in the selected intersection.
  Keep uncovered areas disabled and distinguish them from covered areas with no marks.
- Use one-based word positions within each ayah for the heatmap. Show the level in words as
  well as tint. This keeps the map independent of passage text, snapshots and the renderer.
  Each step pushes a screen so Back restores the previous grid and scroll position.

### 2026-12-16 — P4 synthetic mutashabihat

- Use the first word in reading order for a mark spanning several ayat, regardless of tap order.
  Keep a maximum of five distinct choices, group members first, then computed matches. Within
  each tier sort by descending similarity and then ascending global ayah ID. For group members
  without a stored score use the same common-word fraction as the synthetic build.
- Show a tip for each group at each matching passage position. Keep a singleton’s note on its own.
  The setting defaults on. Skipping leaves the preference alone. The listener sheet sits above
  the controls and a skipped choice leaves the new mark unlinked.
- Label each test note fictional. The frozen notes have English identifiers. Preserve them in
  the UI font without provider credit or an Arabic language label. Real notes, attribution and
  accuracy review remain pending. Only comparison highlights use the skeleton alignment.

### 2026-12-16 — P5 preferences and Android language (P0-13)

- Keep the confirmed in-app language choice as the single saved UI preference. Leave
  `supportedLocales` unset so Android does not offer a second picker that could disagree
  with the stored choice and RTL restart. Android resolves the launcher label separately
  using its device locale. CNG supplies Arabic from the common messages and Expo supplies
  the default English name. Changing the UI language alone leaves the launcher name alone.
- Keep passage preferences device-wide across profiles. Offer 25 percentage point steps
  from 75% to 200% using the existing passage and comparison limits. UI text still follows
  system scaling. A round's explicit weak-spot switch takes precedence over the default.
- Hide types only from the marking bar. Disable hiding the last visible type and show all
  seven for an unusable saved list. Leave stored marks and backup validation unchanged.
  Only offer passage options when passage data is available.

### 2026-12-17 — P5 manual backup (R-52)

- Pin Expo Document Picker 58.0.5, File System 58.0.18 and Sharing 58.0.24 for SDK 58.
  Use the Android system picker and share sheet. Keep JSON uncompressed with a 16 MiB
  limit on both paths to bound in-memory parsing. Warn about the unencrypted contents.
  Delete the picker's cache copy after reading. Give each share a separate private cache file.
  A recipient may read after the chooser closes, so prune copies older than one hour on the
  next export. Chooser dismissal supplies no delivery receipt.
- Offer restore on onboarding and in settings. Require an active profile. Keep the language
  and RTL guard on the device. Merge fills missing preferences and keeps local values on ties.
  Replace removes local sessions, overrides and absent portable preferences. Restart after
  commit to refresh all screens. Recheck the previewed store before writing.
- Use the local ID for identical profile ranges. Recompute merged recency from round starts.
  Reject reassigned owners, conflicting active slots and duplicate type/span identities.
  Newer end times win for rounds, newer creation times for other rows. A missing row is
  not a tombstone. Imported edits invalidate the affected undo stacks and listener handles.
- Only the frozen synthetic round segmentation is supported. Check its word bounds even
  without an asset. Use `none` for exports with no rounds. Preserve independent historical
  mark versions and verbatim snapshots. Revisit compatibility before adding another dataset.

### 2026-12-17 — P5 Android Auto Backup

- Supersede P0-17's temporary WAL inclusion. In restricted full backup mode, checkpoint with
  `wal_checkpoint(TRUNCATE)` before Android measures or copies the file. Fail on a busy or
  incomplete checkpoint. Avoid creating databases and the platform's destructive default
  corruption handler. Use the same single file allowlist for Android 11 and older, Android 12+
  backup and device transfer. The whole user database includes device settings and local editing
  history. Manual v1 exports keep their separate portability rules.

### 2026-12-17 — P5 contrast and color-vision checks

Keep the PLAN §5.4 palette, IDs and glyphs. Use darker or lighter variants for foreground
glyphs and marked control borders so even overlapping badges remain readable. Preserve
30% base tints and reduce the strongest dark weakness alpha from 128 to 112. Use existing
text colors for control boundaries, dashed disabled buttons and 94% pressed opacity.
Fading the entire control lost contrast. Keep subtle dividers decorative. The
[color check](TESTING.md#color-and-accessibility-p5) enforces contrast in Jest and reports
simulated distances as review prompts. P54b still owns non-color state cues and Android checks.

### 2026-12-17 — P54b accessibility

- Keep D-18 and the ordinary two-tap action. Android can expose an ayah as one node.
  Add an optional list of full-width word targets below each flowing block, using the
  same byte slices and session commands. Keep this view choice local to the screen.
  Show global word numbers to match the existing removal and linked-review labels.
  The weak-spots map keeps its separately labeled within-ayah positions.
- Repeat covering spans, overlapping types and earlier weakness as UI text outside
  the flowing text. Keep review targets read-only until Edit. Group related counts,
  show checks for selected controls and use localized creation-order numbers only
  to distinguish identical profile names on Home and in profile management.
- Keep the comparison sheet nonmodal. Hide the covered passage from screen readers
  while leaving marking controls available. After a restore, Back focuses Restart
  because the previous screen may hold invalid database handles. Keep the completion
  body scrollable and allow retry after a reload error. No storage or D-id changes.

### 2026-12-17 — P5 offline preview and credits

- Remove network, overlay and broad storage permissions in the Android release manifest
  overlay. Debug clients retain Metro. Use Android’s picker and share grants. The OS may
  transfer the full user database independently of the app’s network permissions.
- Distinguish the two preview builds in About. Identify the planned text, cross-check
  and notes separately from shipped fonts. Keep synthetic identifiers and original license
  texts verbatim. Pin the generated spike workload and substitute an empty list in ordinary
  releases. This does not approve any real source.
- Generate offline notices from the installed direct dependency pins, app and font licenses.
  Expo Router uses the Expo license and Drizzle uses the standard Apache 2.0 terms supplied
  with the pinned TypeScript toolchain. This inventory does not establish transitive or
  native license completeness.

### 2026-12-18 — UX step 01

Supersedes P3 'redirect unavailable or stale routes home': load failures and missing/stale records now show an explanatory notice with a Home button; ordinary builds without passage data still redirect silently. Approved by Hazem 2026-12-18.

### 2026-12-18 — UX step 02

Centralise the synthetic data label in `TestDataLabel` and preserve each screen’s styling. Removing the label requires Hazem’s approval.

Jest testTimeout 20 s: the first render test per suite can exceed 5 s on a cold transform cache on the shared server (gates 05813390, a551b271).

### 2026-12-18 — UX step 03

- Explain the second tap with a single-word hint. Keeping a selection after marking would change how the next span starts and requires Hazem’s decision under R-26/D-10.
- Confirm hardware Back only while listening with no sheet open. Leave and Pause use the existing exit path, including the return to History for a resumed round.
- Limit Pause to half the header width so the title and test label have room to wrap at large text sizes.

### 2026-12-18 — UX step 04

- Show the original passage range and current mark count above Continue. Omit the caption if the range cannot be resolved.
- Share Review’s confirmation and profile check. Refresh Home’s profile counts and History’s totals after deletion, preserving Review’s exit behavior.

### 2026-12-18 — UX step 05

- Practise the full visible juz, surah and page intersection, including uncovered ayat. Hide the action if the range cannot resolve.
- Reuse the localized breadcrumb as the navigation title below the root and keep the heatmap limited to positions.
- Rely on the existing route guards for empty-state actions. Give only review links a decorative trailing chevron.

### 2026-12-18 — UX step 06

- Use the approved device-storage wording and the same trimmed-name check for Create, its caption and its accessibility hint.
- Pass the profile’s round count to Home’s RoundEntry so the tip shares the existing active-round check without another query.
- Keep conflict guidance specific to handover and pin Continue with Skip tips inside the bottom safe area.

### 2026-12-18 — UX step 07

- Limit name entry to 40 characters in the shared input. Keep stored names and duplicate-name numbering unchanged.
- Use the button’s trimmed-name check for Done and the disabled hint. Keep Android’s default keyboard resizing.
- Explain the existing fallback in current-profile confirmations and reuse Home’s selection action with numbered names in Profiles.

### 2026-12-18 — UX step 08

- Let Button own selected and disabled while keeping caller state such as busy and expanded.
- Mark all six Settings group titles as headings and add the lower-is-better cue only to spoken trend labels.
- F-27 is a proposal only. Recommend التسميع for the activity and جلسة for a saved record pending Hazem’s H-5 decision.

### 2026-12-18 — UX step 09

- Rate available preview journeys separately from build availability. Rate resume for compatible records and document deletion as recovery only.
- Record static navigation discrepancies and device checks without changing product behavior.

### 2026-12-18 — UI redesign step 01

- Keep disabled button colours and replace the dashed outline with 38% opacity. Show selection with a leading check icon.
- Draw the icons with the installed react-native-svg package. Mirror six directional icons in RTL and keep mistake shapes fixed.
- Reuse the full synthetic warning inside the badge and tint it with the existing accent at 22% opacity.
- Give the entire switch row one accessible toggle. Reserve vertical space around chips and segments for 48 dp touch targets.

### 2026-12-18 — UI redesign step 02

- Hazem approved Reciter / Reciters and الحافظ / الحفّاظ for Profile / Profiles, Listening to / تستمع إلى for Current profile, and تسميع for round. Only copy changes. Keep database names, routes, symbols and message keys.
- Move the developer shortcut and counts from Home to Settings. Keep the existing first-launch preview on onboarding for emulator checks.
- Maestro checks the known starting state and the result of each switch tap. Keep passage controls hidden until data is ready.
- Expand archived reciters inline and keep Restore separate from Edit. Show Current as a non-interactive chip within the edit row.
- Choose white or black initials by contrast, including for custom colours from older records. Use the saved reciter name for switching.

### 2026-12-18 — UI redesign step 03

- Keep the reciter sheet available for one reciter. Include the current reciter with a check and selected state.
- Give history and Start again separate touch and accessibility targets. Use the latest completed round’s local start date and mistake count.
- Use a Home-only card tinted with the existing primary colour. Show the same short caption whenever there is no open round, with the first-run ID only before any rounds.

### 2026-12-18 — UI redesign step 04

- Tips and Handover screens removed; R-20 amended (Hazem, 2026-12-18); supersedes the [P3 decision](#2026-12-16--p3-synthetic-passage-preview).
- Keep page one as the default. Filter surah and page numbers by prefix in Arabic-Indic or Latin digits. Keep the advanced controls in place while changing surahs.
- Offer Continue only for an open round. The existing lifecycle has no combined end-and-start operation. Recheck the reciter, data version and open round before navigation.
- Show the hand-over prompt only on fresh starts. Use the original passage for tips and remember Skip by round in memory until the app restarts.

### 2026-12-18 — UI redesign step 05

- Use the original passage addresses in the bar. Keep revealed ayahs in the list and the position label tied to the visible ayah.
- Dock the panel without animation. Show all marks covering a tapped word and exact matches for a span, including hidden types.
- Use focusAfterLayout for panel focus and return focus to the count after the link chooser closes. React Native 0.88 deprecates setAccessibilityFocus in favour of the helper’s focus event.
- Keep Skip for the next Continue. Reopening tips expands them for this visit and returns to the list header without repeating the hand-over prompt.
- Keep the read-only word toggle in Review until its redesign. Listening and editing share the menu and the saved text scale.

### 2026-12-18 — UI redesign step 06

- Keep the existing delta wording in Review. Comparison renders similar ayahs. Scale the type bars to the largest count in the round.
- Show the resume conflict inside the options sheet. Keep Delete available with its existing confirmation and retain read-only word access in the passage.
- Plot eight attempts per page on a common scale, label every value and emphasize the latest visible point. Keep Home’s miniature bars.
- Start again uses the original endpoints even after reveals. Empty history keeps its existing New round path.

### 2026-12-18 — UI redesign step 07

- Pop the number of pushed levels after checking the ancestor’s path, reciter and version. Replace the route for a direct link without that ancestor. Expo Router’s dismissTo can match the current screen by name.
- Use three weakness tints and green for clear tiles. Add a transition swatch in the legend only, keeping R-31 thresholds and spoken levels intact.
- Fit up to five square tiles per row. Allow the legend to wrap at large text sizes. Keep the practice range within the selected juz’ and surah.

### 2026-12-18 — UI redesign step 08

- Keep the suggested colour editable on first launch. Confirmation saves the draft name across language reload. Colour returns to the suggestion on restart, without a new setting.
- Keep About backups available before creation. The route adds the existing Android backup and sharing disclosures to the scrollable screen without changing backup operations.
- Keep one synthetic badge visible. The number chooser takes over the warning while open. The comparison sheet shares the round header badge.
- Keep 48 dp language targets and let the privacy line wrap at large text sizes. Keep external credit links underlined and native links for accessibility.

### 2026-12-18 — Approved app icon (supersedes P0-20)

- Keep Hazem’s approved PNG unchanged as the master. Replace the placeholder generator with a checksum-guarded Pillow script.
- Use the original green (#0D5640) behind the adaptive foreground. Hazem approved the simplified two-page mark with a four-point star for small sizes. Keep it inside the 66 dp safe circle. The themed mask uses the same silhouette.
- Keep the detailed artwork for the standard icon and both splash backgrounds. Use the compact badge in the existing 40 dp onboarding position. The adjacent app name supplies the accessible label.

### 2026-12-18 — UI redesign step 09

- Bring the selected ayah into view on list load and resize. Keep the tips card available above it after a process restart.
- Wait for the first recent row before tapping. Scrolling immediately after navigation can move past it.
- Use the approved artwork in the verification PR at Hazem’s request. Keep the compact mark on Android and onboarding, with the original on the standard icon and splash.
- Adapt the seven ImageGen concepts to SVG paths for Settings, the palette and Review. Keep the existing theme inks and inline glyphs.
- Measure the tips header directly after Skip. Scroll only for a block outside the resized viewport.
- Hazem authorized resuming device verification and backup work with the private Hafs build. Keep the data and its source-specific checks outside the public branch.
- Validate restored marks against the installed passage index. Keep the original synthetic calculation for installs without a passage source. Reject round imports across data versions.

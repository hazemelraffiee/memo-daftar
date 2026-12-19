Stacked on ui/08-onboarding-polish; merge that first.

# UI redesign step 09 · Emulator verification and final fixes

## Shipped

| Step | PR      | Change                                                                 |
| ---- | ------- | ---------------------------------------------------------------------- |
| 01   | #33     | Shared icons, accessible controls, app bar, sheets and test data badge |
| 02   | #34     | Reciter terminology, grouped Settings and reciter management           |
| 03   | #35     | Reciter switcher, Continue, recent trends and restart from Home        |
| 04   | #36     | Picker, direct start and dismissible listener cards                    |
| 05   | #37     | Listening menu and docked marking panel                                |
| 06   | #38     | Review totals, options and passage history chart                       |
| 07   | #39     | Weak spot grids, legend, breadcrumbs and practice                      |
| 08   | #40     | Onboarding, privacy, About and consistency checks                      |
| 09   | This PR | Approved icon set, device fixes and bilingual Maestro tour             |

## Decisions

- Scroll to the selected ayah when the list loads or resizes. Expanded tips after restart could leave the selected word behind the panel.
- Wait for the recent row at the top of the picker. An early swipe could skip it.
- Include Hazem’s approved artwork here. Use two pages and a star for Android and onboarding, with the original on the standard icon and splash.
- Use the seven ImageGen pictograms as native SVGs in Settings, Listening and Review. Keep inline badges unchanged.
- Measure the header and scroll only when the selected block extends beyond the viewport.
- With Hazem’s authorization, resume verification on the private Hafs package. Keep the sources, database and private flow inputs out of Git. The public build still uses its existing data configuration.
- Use the installed passage index for backup merge and replace. Reject round imports from a different data version. Preserve the frozen fallback for profile-only installs.

## Tests added/changed

- `src/db/__tests__/backup.test.ts` covers both restore modes, version conflicts, variable word counts and rejection without writes.
- `src/__tests__/Round.test.tsx` checks the singular label alongside the existing plural check.
- `.maestro/ui-tour.yaml` and `.maestro/steps/tour.yaml` cover the main screens. Updated `p3.yaml`, `steps/round.yaml`, `history.yaml` and `weak-spots.yaml` for restored selections, restart, recents and split pages.
- No testIDs removed or renamed.

## Gate

Arabic onboarding verification gate `642cc931` passed 246 tests in 43 suites and both snapshots. It used a clean copy of the staged files with a frozen install (`becbf20f`) to generate the synthetic fixture and notices and exclude untracked plans and browser captures.

Step 09 gate `e01f08db` passed 246 tests in 43 suites, both snapshots and 100% domain coverage. Both focused backup suites passed all 19 tests.

Baseline job `2fc3b3f2` passed 244 tests in 43 suites. All 42 focused Round tests and 14 Maestro syntax checks passed.
The icon worktree verified the master hash, regeneration and 30 native images across five densities (prebuild `091d19d6`).

## Device checks

Android 16, 1080×2400 at 420 dpi, 1.5× system text. The first two runs used a clean build directory with frozen dependencies and the existing synthetic fixture verified against the pinned SHA-256. Only the local session setup set the font scale and system theme.

First APK `7223a400`, Maestro `e88985df`. Six of eight passed. P3 lost sight of the next block under restored tips and History scrolled past recents. Reviewed all 80 PNGs including both failures under `artifacts/ui-redesign/run1/maestro/`.

Second APK `8bbb2ca7`, Maestro `bd9422a6`. Reviewed all 63 PNGs under `artifacts/ui-redesign/run2/`. Backup, Similar, Tour and Preferences passed. P3 entered a duplicate first letter. Profiles, Weak spots and History scrolled before the picker settled. The tour exposed overscroll after Skip. Added a shared `steps/first-surah.yaml`, explicit waits for navigation and an assertion that the block remains visible above the panel.

Hazem cancelled synthetic rebuild `52ad26bf` and authorized continuing with real data. Job `528680c6` built the private review update for ARM64 and x86_64. The package and signing certificate match the previous private build. Verified alignment, SQLite integrity, all 6,236 source ayahs and all 77,429 indexed word slices. The private checks use the review package ID, labels, actual word spans and matching comparison targets.

Third run `d1cae2da` passed seven of eight on the Hafs APK. Reviewed all 89 PNGs under the private build’s `artifacts/ui-redesign/run3/`. The Weak spots flow searched for a word outside the covered range. The failure screenshot showed the marked and clear tiles correctly. Changed the private scroll target to the last covered word and kept both tile assertions.

Final run `393a8ce2` passed **8/8** in 37m 20s on the same APK. Reviewed all 93 PNGs in the private build’s `artifacts/ui-redesign/run4/maestro/`. The original flow names still mention synthetic or fictional content. The final two runs used the private Hafs equivalents.

| Flow        | Final result                                                    |
| ----------- | --------------------------------------------------------------- |
| p3          | Passed · restart, marking, span, reveal, resume and edit        |
| backup      | Passed · entry and Android picker cancellation                  |
| profiles    | Passed · isolation and Arabic onboarding                        |
| similar     | Passed · comparisons, saved links and missing targets           |
| weak-spots  | Passed · marked and clear words, practice and reciter isolation |
| ui-tour     | Passed · English light and Arabic dark                          |
| preferences | Passed · persistence and language reload                        |
| history     | Passed · edits, trends and deletion                             |

The tour shows mirrored back arrows, chevrons, reciter rows and panel controls, localized digits, distinct passage and interface fonts, visible tints and badges, and the selected word above the panel after Skip and after restart. Each screen keeps a clear primary action. No obsolete profile or session labels appeared. Maestro captured English and Arabic onboarding in light mode.

### Arabic dark onboarding

ADB jobs `5855df46` and `9533677b` used the private review APK (version code 2, x86_64). Cleared app data and set system dark mode before launch. Confirmed night mode and 1.5× text both before launch and after the language restart. The Arabic selector was checked and “من يحفظ؟” appeared.

Reviewed the final captures under `~/Downloads/memo-daftar-ui09/ar-dark/final/` (`english.png`, `top.png`, `bottom.png`, `keyboard.png`, `typed.png`, `scrolled.png` and `complete.png`). The language control and five swatches mirrored correctly. The Plex headings, labels and placeholder aligned to the right. With the keyboard closed, the entire form fit without clipping, including the privacy lock and backup link. The keyboard covered the footer and part of Start. Swiping dismissed it and revealed both. Start was dimmed with an empty name and enabled after entry. ADB bulk input duplicated the first letter once. Individual keyboard taps produced “Mira” correctly. Contrast measured 7.21:1 for muted text on the page and 8.18:1 for the enabled Start label.

## Mockup differences

- D-05 asks who is memorizing. Resume stays in Review options. Hizb and Quarter remain visible. Synthetic passages use numbered surahs. Previous and next reveals remain. D-18 uses tints and glyphs on marks.
- Settings retains size buttons and switches. The picker opens on a page-one range with numeric search. The full synthetic warning takes more space than the mockup badge.
- Listening shows the count and range without a live timer. Review shows the duration. Reciters uses a full-width Add action. At large text the English chips, privacy line and breadcrumbs can wrap.

## Follow-ups

- At 1.5×, chips and breadcrumbs wrap. The comparison card and restored mark panel can require scrolling. No persistent clipping of the selected word was evident.
- Check installation over the previous review build and a full backup file round trip on a physical Pixel. The emulator checked picker cancellation. Automated database tests covered merge and replace.
- The final two runs used private flow adaptations. The public synthetic flows have not been rerun since the switch. Keep source and accuracy review separate before any public data release, including the seven word-boundary and three navigation differences.

## Branch

`ui/09-verify` from `origin/ui/08-onboarding-polish` at `e8e4856`. Targets main.

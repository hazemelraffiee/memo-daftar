# UX step 09 · Final retrace

Stacked on ux/08-a11y-terms; merge that first.

## Shipped

- F-29. Re-traced all ten journeys at `bdad8aa` and corrected the review against the stacked code and bilingual messages.
- Separated the intentional preview gate from load failures, credited backup and About links to main, and recorded deferred work.

### Findings

| Finding                      | Status                          | PR       |
| ---------------------------- | ------------------------------- | -------- |
| F-01 Silent failures         | Fixed in step 01                | #24      |
| F-02 Bare spinners           | Fixed in step 01                | #24      |
| F-03 Repeated test warning   | Fixed in step 02                | #25      |
| F-04 Dead placeholder        | Fixed in step 02                | #25      |
| F-05 Leaving Listening       | Fixed in step 03                | #26      |
| F-06 End round placement     | Fixed in step 03                | #26      |
| F-07 Selection guidance      | Fixed in step 03                | #26      |
| F-08 Continue context        | Fixed in step 04                | #27      |
| F-09 Version mismatch        | Fixed in step 04                | #27      |
| F-10 Missing Review record   | Fixed in step 01, checked in 04 | #24, #27 |
| F-11 Weak spots detail       | Fixed in step 05                | #28      |
| F-12 Empty screens           | Fixed in step 05                | #28      |
| F-13 History affordance      | Fixed in step 05                | #28      |
| F-14b Language restart       | Fixed in step 01                | #24      |
| F-15 First run               | Fixed in step 06                | #29      |
| F-16 Handover emphasis       | Fixed in step 06                | #29      |
| F-17 Handover conflict       | Fixed in step 06                | #29      |
| F-18 Tips actions            | Fixed in step 06                | #29      |
| F-19 Name entry              | Fixed in step 07                | #30      |
| F-20 Disabled actions        | Fixed in steps 06 and 07        | #29, #30 |
| F-21 Current profile removal | Fixed in step 07                | #30      |
| F-22 Profile switching       | Fixed in step 07                | #30      |
| F-23 Keyboard occlusion      | Open, needs device check        | #30      |
| F-24 Button state            | Fixed in step 08                | #31      |
| F-25 Settings headings       | Fixed in step 08                | #31      |
| F-26 About links             | Refuted before chain            | #23      |
| F-27 Arabic terminology      | Human-gate H-5                  | #31      |
| F-28 Trend description       | Fixed in step 08                | #31      |
| F-29 Stale ratings           | Fixed in step 09                | This PR  |

### Journey ratings

| #   | Journey                      | Before                      | After    |
| --- | ---------------------------- | --------------------------- | -------- |
| 1   | First launch to listening    | Easy / Difficult in release | Easy     |
| 2   | Start a new round            | Moderate                    | Moderate |
| 3   | Mark and correct             | Moderate                    | Moderate |
| 4   | Finish and review            | Moderate                    | Moderate |
| 5   | Resume                       | Easy / Difficult if blocked | Easy     |
| 6   | Find and practise weak spots | Difficult                   | Moderate |
| 7   | Open an old round            | Easy                        | Easy     |
| 8   | Switch language              | Easy                        | Easy     |
| 9   | Manage profiles              | Moderate                    | Moderate |
| 10  | Back up or move data         | Difficult                   | Moderate |

The first and fifth ratings cover available preview paths. Ordinary builds omit round entry.
Deleting an incompatible round frees the slot but cannot recover its contents.

## Decisions

- Rate available preview journeys separately from build availability. Rate resume for compatible records and document deletion as recovery only.
- Record static navigation discrepancies and device checks without changing product behavior.

## Tests added

None. Documentation only. Ran the existing `src/__tests__/Notices.test.tsx` suite (10 tests), TypeScript and bilingual parity checks.

## Gate

Job `3ca66df4` passed (exit 0), 205 tests in 33 suites and 100% domain line coverage.
Used a clean worktree with frozen dependencies to exclude stale generated routes and untracked chain plans.

## Coherence checks

- No `rangePicker.test` references outside TestDataLabel or its tests.
- All seven Home redirects in `src/app` are intentional. `range-picker.tsx:11`, `weak-spots.tsx:16`,
  `passage/[passageId].tsx:12`, `round/tips.tsx:24` and `round/handover.tsx:28` guard a missing
  current profile or null passage source. `onboarding.tsx:28` exits once a profile is current.
  `(dev)/spike.tsx:8` excludes builds without developer access.
- Outside the routes, `src/rounds/RoundScreen.tsx:29,42` silently handles null passages, absent or invalid
  IDs and the wrong round phase. Missing records with a supplied ID show a notice.

## Not done / follow-ups

- From Weak spots → Practise this page, handover’s Edit passage calls Back and returns to the map detail.
  Active practice also borrows Review’s “resuming” warning. Review the destination and wording.
- Pause · Home can return to History after Resume. Check whether the label should follow the destination.
- Review can render an empty body if comparison data vanishes after load. No normal reproduction found.
  Version-mismatch recovery has synthetic test coverage only. No migration.
- See UX-REVIEW.md for the deferred list. No product edits, emulator, Gradle build or device sign-off in step 09.

### Open HUMAN-GATES

- **H-1** Removing, hiding or rewording the synthetic test-data label, enabling passage data in release builds, or anything involving real Quran data or per-source approval.
- **H-2** Backup, export or restore of user data (shipped in PR #23; no step touches `src/backup`).
- **H-3** Dependency bumps or any `package.json` / lockfile change.
- **H-4** Any D-decision or marking-semantics change, including keeping the selection after a mark (R-26/D-10).
- **H-5** Arabic terminology change (تسميع versus جلسة); step 08 only writes the proposal.
- **H-6** Showing word text on the weak-spots leaf (reverses the P4 independence from passage text).
- **H-7** Merging any PR.

## Needs device check

Run in Arabic and English with TalkBack, light and dark themes and up to 2× UI text on a narrow Android phone.

- [ ] Choose a passage announces its visible loading label. Failed data shows the Home alert below the profile
      and a reachable Home button on the notice. Deleted Review links remain readable. Stale handover starts alert over Home.
- [ ] Compare synthetic labels to step 01. Home and Weak spots have medium captions. Picker and handover
      have primary semibold body text. Primary captions are medium in History, semibold in Tips and regular
      in Listening and Review. Wheel and comparison sheet have muted regular and semibold captions respectively.
      Check wrapping and control placement.
- [ ] Welcome wraps and explains disabled Create until a name is entered. On Welcome and Add/Edit the keyboard
      leaves the field and action visible (F-23). Paste stops at 40 characters. Done dismisses and submits only valid names.
      Check editor hints, numbered Use this profile actions and fallback warnings only for current-profile removal.
- [ ] Home shows the short-range tip before the first round and hides it on start. Scroll Tips to the last note.
      Continue and Skip tips stay above the gesture bar and open handover. Check instruction contrast and Continue
      for an existing round.
- [ ] At 320 × 568 dp and 2× text, Listening has a usable passage, wrapping header and scrollable types above
      both fixed rows. Hear Pause’s saved-marks hint. Select a word then a span. The hint disappears without
      a second live announcement. Check individual targets, mark feedback and haptics.
- [ ] Hardware Back closes comparison first. Stay keeps listening. Leave and Pause return to Home or originating
      History. Back from Edit returns to Review without a prompt. Pause a marked cross-surah round. Check the
      Home caption wraps, reads range then total, and Continue restores marks. Kill and reopen to check selection and timing.
- [ ] Drill down and back in Weak spots. Match title to path and keep the first covered word visible.
      Practise a page spanning surahs and check tips appear only when enabled and available. Handover must
      match the displayed intersection. Check Edit passage’s destination and disabled practice during a paused round.
- [ ] Empty Weak spots and History open the picker. History chevrons trail in both directions and only the
      summary is spoken. Open Review, cancel deletion, then confirm and verify the refreshed trend or empty state.
      Listen on Home and History for chronological counts with “Lower is better.” or “الأقل أفضل.” once per chart.
- [ ] Switch language both ways. Check draft retention, direction and the one-shot RTL guard without a reload loop.
      Simulate picker restart failure and verify the alert and saved choice after manual restart.
- [ ] Navigate all six Settings headings in order with preview data. Hear selected language and disabled size limits.
      Toggle About notices and hear expanded or collapsed. Backup controls announce busy and disabled, then
      recover on cancellation. Check file preview, confirmation and restart on a disposable installation.
- [ ] Rerun the Maestro flows in `.maestro/` on disposable `car-emu-phone` following docs/TESTING.md.
      Inspect captures for clipping, mirrored navigation, localized digits and readable heat levels.

## Branch

`ux/09-final-retrace` from `origin/ux/08-a11y-terms` at `bdad8aa`. PR targets main. Merge #24 through #31 in order first.

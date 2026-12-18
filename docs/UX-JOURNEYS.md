# UX journeys review

Re-traced on ux/09-final-retrace at bdad8aa by UX step 09.

Static trace of the Android preview on 2026-12-18. Ratings describe the available paths in the code,
using Easy / Moderate / Difficult. Counts exclude typing, scrolling and system dialogs unless specified.
The earlier ratings came from `feat/seal-icon`. See the [finding register](UX-REVIEW.md) and
[device checklist](handoff/UX-FINAL.md#needs-device-check). No phone or emulator was used.

## Summary

| #   | Journey                      | Before                      | After    | Shortest path or constraint                                                 |
| --- | ---------------------------- | --------------------------- | -------- | --------------------------------------------------------------------------- |
| 1   | First launch to listening    | Easy / Difficult in release | Easy     | Focus, create, then three actions plus optional tips in preview             |
| 2   | Start a new round            | Moderate                    | Moderate | Three actions plus optional tips, more for wheels                           |
| 3   | Mark and correct             | Moderate                    | Moderate | Two taps per word, three per span, one to undo                              |
| 4   | Finish and review            | Moderate                    | Moderate | One tap to finish, scroll to locate marks                                   |
| 5   | Resume                       | Easy / Difficult if blocked | Easy     | One tap for compatible rounds. Incompatible rounds can only be deleted here |
| 6   | Find and practise weak spots | Difficult                   | Moderate | Four taps to the map detail, two more to listen plus optional tips          |
| 7   | Open an old round            | Easy                        | Easy     | Two taps for a recent attempt                                               |
| 8   | Switch language              | Easy                        | Easy     | Settings, language, confirm                                                 |
| 9   | Manage profiles              | Moderate                    | Moderate | One tap to switch on Home, four to delete including confirmation            |
| 10  | Back up or move data         | Difficult                   | Moderate | System file handling and a restore decision                                 |

## 1. First launch to listening · Easy

1. Home sends a user without a current profile to Welcome. The device language supplies the initial choice.
   Welcome explains that the listener holds the phone and taps missed words. Records are stored on this device.
   Choose another language and confirm to keep a draft name through restart, or restore a file (journey 10).
2. Focus the name field. A blank or whitespace-only name keeps Create profile disabled with a caption and
   accessibility hint. Enter a name and use Done or Create profile. The app assigns a colour, saves the
   language and opens Home with the new profile current.
3. Home shows the name, round count or empty message, and separate histories. With preview data ready,
   New round includes a short-range suggestion when there are no rounds. Accept page 1, tap Hand over phone,
   pass through any tips, then tap Start listening.
4. Ordinary builds offer profile management and Settings. R-1 is **not a defect: the synthetic-data gate is
   intentional**. `PassageProvider` needs `EXPO_PUBLIC_SYNTHETIC_DB=1` and either development mode or
   `EXPO_PUBLIC_SHOW_DEV=1`. No approved real source ships. A failed load instead shows a reopen message
   below the profile. The synthetic warning stays visible wherever preview material is used.

Trace through `app/index`, `app/onboarding`, `passages/PassageProvider` and `rounds/HomeRounds` under `src/`.
Steps 01 (#24), 02 (#25), 06 (#29) and 07 (#30) cover errors, shared warnings, guidance and name submission.

## 2. Start a new round · Moderate

1. Choose New round. Choose a passage shows the reciter and first page. Open a surah, juz’, hizb, quarter
   or page wheel and tap a number to fill both endpoints. Cancel leaves them alone. A partial range has no
   exact shortcut check. Recent passages below the main action fill both endpoints in one tap.
2. Adjust From and To independently with surah and ayah wheels. Changing surah clamps the ayah if needed.
   Long lists require scrolling. A reversed range replaces the estimate with guidance and disables Hand over
   phone. Valid ranges show both addresses, words and estimated time.
3. Tap Hand over phone. When enabled and available, Before you start shows fictional notes and comparisons.
   Continue and Skip tips stay below the list and both lead to handover. Skipping leaves the preference intact.
4. Check the reciter and range, read the marking instructions and tap Start listening. Edit passage goes
   back to the preceding screen, normally the picker. Home exits. If a round is already open, the explanation
   and Continue round refer to that existing round. A stale selection shows a notice. A change detected at
   start raises an alert and returns Home.

Trace through `app/range-picker`, `passages/Picker`, `NumberWheel`, `Summary` and `app/round/{tips,handover}`.
Steps 01 (#24) and 06 (#29) improved failure handling, handover and pinned actions. R-4 is **not a defect:
Settings offers tips when passage data is ready**.

## 3. Mark a word, span or correction · Moderate

1. Listening shows location, Earlier weak spots and the passage. Reveal adjacent ayat as needed. Tap a word
   in flowing text or enable Individual words for separate targets. A count and hint explain the choice of
   a type or another word. R-8 is **not a defect: passage size has its own 75–200% setting**.
2. Tap a different word to extend across either direction, including across ayat. Further taps move the end.
   Tap either endpoint or Clear selection to start over. Tap a visible type to save. A tint, glyph at the
   span end and text details identify marks. Additions request light haptics. Similar ayah offers a link or
   Skip link. Skipping keeps the mark.
3. Reselect for another type. Undo and Redo clear selection, as does a mark change. Undo also removes a link
   with its new mark. Select one word for Remove buttons covering it, including spans, or reselect the exact
   span and tap its checked type to remove it. R-2 is **not a defect: global endpoints distinguish overlaps**
   and match Individual words (P54b).

Trace through `app/round/listen`, `rounds/{Passage,WordDetails,Controls,SimilarSheet,session}` and
`domain/round`. Step 03 (#26) added the hint and separated actions. Repeated selection still costs taps (H-4).

## 4. Finish and review · Moderate

1. Tap End round on its own row below Undo and Redo. A successful save replaces Listening with Round review
   immediately. Read total, first attempt or change from the preceding attempt, duration and all seven counts.
   Scroll through the read-only passage for marks and linked comparisons. There is no jump to a mark.
2. Edit marks pauses timing. Done or Back in editing returns to Review. Resume round restarts listening
   unless another round is active, in which case the screen explains the conflict.
3. Delete round asks for permanent confirmation. Cancel stays in Review. Successful deletion or Done exits
   to the originating History or Home. A deleted ID shows an explanation and Home. An absent ID or wrong
   phase redirects silently. After a successful load, a missing comparison would still leave the review body
   empty. No ordinary reproduction was established.

Trace through `app/round/review`, `rounds/{RoundScreen,Review,useDeleteRound}` and `db/analysis`.
Steps 01 (#24), 03 (#26) and 04 (#27) cover missing records, action placement and shared deletion.

## 5. Resume after an interruption · Easy for compatible rounds

1. Pause · Home exits directly. Hardware Back closes a comparison first, then offers Stay or Leave during
   listening and explains that marks are saved. A round resumed from History returns there when possible,
   even though the pause label says Home.
2. On Home, Continue round replaces New round. Above it are the original range and mistake count when the
   range resolves. Tap once to reopen. SQLite restores saved selection, marks, revealed bounds and undo
   position. The per-round weak-spot choice persists. Background time is excluded. Sudden process loss can
   lose elapsed time since the last write (periodic checkpoint every five seconds).
3. A save error advises reopening from Home. An incompatible active record shows why it cannot open and
   offers confirmed deletion. Cancel keeps it. Deleting restores the ability to start again and loses that
   round. There is no conversion. The provider rejects an unexpected asset version before opening it.

Trace through `rounds/{RoundScreen,HomeRounds,lifecycle}` and `db/rounds`. Steps 01 (#24), 03 (#26)
and 04 (#27) added explanations, Back confirmation, context and recovery.

## 6. Find and practise weak spots · Moderate

1. Tap Weak spots on Home. With no finished coverage, New round opens the picker. Otherwise follow a
   covered juz’, surah and page. The title repeats the selected path. Back retreats one level.
2. Tiles show coverage and peak weakness from finished rounds. Uncovered tiles are disabled and dashed.
   R-3 is **not a defect: using the maximum keeps a single weak word visible**. The detail groups positions
   within each ayah by number and names their levels. Unseen ayat are labelled. Word text requires H-6.
3. Practise this page opens optional tips then handover for the displayed intersection, including unseen
   ayat. Start listening to practise. An unresolved range hides the action. An active round disables it.
   The warning refers to resuming, although this action starts practice. Edit passage here returns to
   the map detail because handover uses Back. The user must leave the map to select arbitrary endpoints.

Trace through `app/weak-spots`, `passages/WeakSpots`, `domain/weakMap` and `app/round/handover`.
Steps 01 (#24) and 05 (#28) added stale-path notices, titles and direct practice. Mapping positions still takes effort.

## 7. Open an old round · Easy

1. Choose one of three recent ranges on Home. Earlier passages adds ten. Each card shows the latest total
   and a small trend, or a message if no attempt is finished.
2. Passage history shows up to eight finished attempts per page. Bars run oldest first with totals and a
   baseline for zero. The newest-first list shows round number, date, time, duration and mistakes.
   Use older/newer controls to page. Spoken charts explain that lower is better.
3. Tap a row with a chevron for Review. History, Done or Back returns to the list. The route refreshes
   profiles on focus and History rereads totals on render. Incompatible rows offer confirmed deletion
   instead of Review. Local removal refreshes totals and clamps the page. Empty History offers New round,
   which opens the general picker.

Trace through `rounds/HomeRounds`, `app/passage/[passageId]`, `profiles/useProfiles` and
`passages/{History,Trend}`. Steps 04 (#27), 05 (#28) and 08 (#31) added recovery, links and spoken context.

## 8. Switch language and direction · Easy

1. Open Settings from Home. The current language is checked. Choose العربية or English. Selecting the
   current option does nothing. R-9 is **not a defect: the confirmation uses the current UI language**.
2. Cancel keeps the current setting. Confirm saves the choice, requests the matching direction and reloads.
   A failed picker restart explains how to reopen manually. Welcome also preserves the draft name.
3. Startup checks native direction and can request one additional reload per language. The guard prevents
   repeated attempts. Arabic UI numbers use Arabic-Indic digits. About and credits explains data availability,
   storage, system backup and sharing. F-26 is **not a defect: main already had underlined links with link
   roles and a failure alert** before the chain.

Trace through `app/settings/{index,about}`, `components/LanguagePicker`, `app/_layout` and `i18n/index`.
Steps 01 (#24) and 08 (#31) added picker failure handling and accessible headings and button states.

## 9. Create, switch, archive or delete a profile · Moderate

1. Open Manage profiles, then Add profile. Enter up to 40 characters, optionally choose a colour and tap
   Add profile or Done. Creation selects the new profile. Edit profile offers the same fields and Save
   changes. A blank name disables submission and shows the reason.
2. Tap another active profile on Home or Use this profile in Profiles. The Current label moves. R-7 is
   **not a defect: identical names receive creation-order numbers** on Home and in Profiles, including
   archived namesakes in the numbering.
3. In Edit, confirm Archive profile to hide it and keep its rounds. Restore in Archived returns it immediately
   without switching. Delete profile warns of permanent loss and counts all rounds. Removing the current
   profile warns that the oldest remaining profile takes over. The last active profile shows an explanation
   instead of either action. Save failures refresh the list state and show an alert.

Trace through `app/settings/{profiles,profile}`, `profiles/{ProfileFields,displayName}` and `db/profiles`.
Step 07 (#30) added input limits, submission, explanations, warnings and direct switching. Removal still requires Edit.

## 10. Back up or move data · Moderate

1. Open Settings → Backup and restore. With a profile, read the privacy warning and choose Share backup file.
   Select a trusted destination in Android. The unencrypted file includes all profiles, rounds, mistakes and
   portable preferences. Language and undo history stay out. Closing the chooser does not confirm delivery.
2. On the destination use Restore from a file on Welcome or Backup and restore in Settings. Choose file opens
   the system picker. A valid .memodaftar file shows its date and counts for profiles, passages, rounds and
   mistakes. Invalid, oversized or incompatible files produce alerts.
3. Cancel, Merge records while keeping local preferences, or Replace all to erase local profiles and apply the
   file. Review the warning and confirm. Changed rounds can lose undo history. Language stays local. Tap
   Restart to apply changes. If restart fails, reopen manually. Ordinary builds can store and export imported
   rounds but cannot display them without passage data.

Trace through `app/settings/backup`, `backup/{BackupLink,BackupScreen,files}` and `messages/{en,ar}/backup.json`.
R-5 is **not a defect: PR #23 shipped manual restore and export plus Android Auto Backup**. R-6 is
**not a defect: the old placeholder was unreachable**. Step 02 (#25) removed it. Step 08 (#31)
preserved busy and disabled state through the shared button. Moving data still requires a private file transfer.

## Needs device check

Use the [combined checklist](handoff/UX-FINAL.md#needs-device-check) for layout, keyboard, navigation,
TalkBack, restart, Android file handling and Maestro. These ratings are static assessments.

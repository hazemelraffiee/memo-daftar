# UX review

Re-traced on ux/09-final-retrace at bdad8aa by UX step 09.

Static review, 2026-12-18. This replaces the earlier `feat/seal-icon` assessment. The [ten journeys](UX-JOURNEYS.md)
describe the interactions and code paths. “Fixed” refers to the scoped change on the stacked branch.
[Android verification](handoff/UX-FINAL.md#needs-device-check) remains open.

## Finding register

| Finding                      | Status                          | PR       | Result                                                                                                          |
| ---------------------------- | ------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------- |
| F-01 Silent failures         | Fixed in step 01                | #24      | Home explains data errors. Passage and round routes offer notices with Home for failed loads and stale records. |
| F-02 Bare spinners           | Fixed in step 01                | #24      | Shared Loading shows text and labels the indicator.                                                             |
| F-03 Repeated test warning   | Fixed in step 02                | #25      | Nine call sites share TestDataLabel. The warning itself is intentional (H-1).                                   |
| F-04 Dead placeholder        | Fixed in step 02                | #25      | Removed Placeholder and both comingIn keys.                                                                     |
| F-05 Leaving Listening       | Fixed in step 03                | #26      | Pause has a saved-marks hint. Hardware Back closes a sheet first, then offers Stay or Leave.                    |
| F-06 End round placement     | Fixed in step 03                | #26      | End round sits below Undo and Redo on a separate row.                                                           |
| F-07 Selection guidance      | Fixed in step 03                | #26      | Single-word hint explains extension. Retaining selection requires H-4.                                          |
| F-08 Continue context        | Fixed in step 04                | #27      | Original range and mistake count appear when the range resolves.                                                |
| F-09 Version mismatch        | Fixed in step 04                | #27      | Home and History offer confirmed deletion with refresh. No conversion.                                          |
| F-10 Missing Review record   | Fixed in step 01, checked in 04 | #24, #27 | A missing record for a supplied ID gets a notice. Absent IDs and phase mismatches still redirect.               |
| F-11 Weak spots detail       | Fixed in step 05                | #28      | Path in title and direct practice for the displayed range. Active rounds disable practice.                      |
| F-12 Empty screens           | Fixed in step 05                | #28      | Empty History and Weak spots link to the picker.                                                                |
| F-13 History affordance      | Fixed in step 05                | #28      | Review links have a localized decorative chevron.                                                               |
| F-14b Language restart       | Fixed in step 01                | #24      | Picker reports reload failure and gives manual restart instructions.                                            |
| F-15 First run               | Fixed in step 06                | #29      | Welcome explains listener, storage and required name. Home suggests a short first range.                        |
| F-16 Handover emphasis       | Fixed in step 06                | #29      | Instructions use medium weight and normal body colour.                                                          |
| F-17 Handover conflict       | Fixed in step 06                | #29      | Guidance explains Continue for an open round.                                                                   |
| F-18 Tips actions            | Fixed in step 06                | #29      | Both actions sit outside the scrolling list.                                                                    |
| F-19 Name entry              | Fixed in step 07                | #30      | 40-character input limit and Done for valid names.                                                              |
| F-20 Disabled actions        | Fixed in steps 06 and 07        | #29, #30 | Blank names have visible and accessible guidance.                                                               |
| F-21 Current profile removal | Fixed in step 07                | #30      | Archive and delete warn about the oldest remaining profile taking over.                                         |
| F-22 Profile switching       | Fixed in step 07                | #30      | Other active rows offer Use this profile.                                                                       |
| F-23 Keyboard occlusion      | Open, needs device check        | #30      | Native resizing retained. Check Welcome and Add/Edit.                                                           |
| F-24 Button state            | Fixed in step 08                | #31      | Button controls selected and disabled, preserving busy and expanded.                                            |
| F-25 Settings headings       | Fixed in step 08                | #31      | Language, theme and four conditional passage headings expose header roles.                                      |
| F-26 About links             | Refuted before chain            | #23      | Not a defect: main already underlined links, assigned link roles and caught open failures.                      |
| F-27 Arabic terminology      | Human-gate H-5                  | #31      | Step 08 wrote a proposal only. No terminology migration.                                                        |
| F-28 Trend description       | Fixed in step 08                | #31      | Spoken labels add “Lower is better.” Visible axes were outside scope.                                           |
| F-29 Stale ratings           | Fixed in step 09                | This PR  | Retraced ten journeys and separated build availability from difficulty.                                         |

## Refuted claims

These R numbers refer to the UX review, separate from the product requirements in PLAN.

- R-1, missing New round in ordinary releases, is not a defect: P3 requires the explicit synthetic preview opt-in.
- R-2, global word endpoints, is not a defect: P54b uses them to distinguish overlapping spans.
- R-3, peak weakness, is not a defect: P4 keeps one weak word visible and shows coverage separately.
- R-4, missing tips preference, is not a defect: Settings shows it with a loaded passage source.
- R-5, missing backup, is not a defect: #23 shipped export, restore and Android Auto Backup. About explains sharing and OS transfer.
- R-6, reachable “Built in P5”, is not a defect: the placeholder was dead before #25 removed it.
- R-7, duplicate names, is not a defect: Home and Profiles number namesakes by creation order.
- R-8, independent passage scaling, is not a defect: Settings controls it separately from system UI text.
- R-9, confirmation language, is not a defect: the alert uses the current UI language.
- The synthetic warning is not a defect: it identifies fictional material. Step 02 kept its copy and styling.

## Open observations

- From Weak spots, Edit passage goes back to the map detail. A disabled practice action uses Review’s
  “resuming” wording. From History, Pause · Home can return to History. Check these destinations and labels together.
- Review still returns an empty body if comparison data disappears after loading. No normal path reproduced
  this condition. The summary scrolls away, all seven counts appear and there is no jump to a mark.
- The root direction reload has a one-shot guard. The picker handles its own restart error. Native direction
  after a failed guarded reload needs a device check.
- Empty History and Weak spots can open the picker during an active round. Handover then offers the existing
  round. The practice button on a populated map detail is disabled in this case.
- Fixed-order type chips, the 52% controls cap, inline targets and a red-bordered profile delete action
  remain. Individual words offers larger controls. Delete also has text and a permanent-loss confirmation.

## Deferred / not scheduled

- End-round confirmation. Finishing remains immediate and Review can offer Resume.
- A second tap on an active chip removes the mark after reselecting the exact span (R-27). Changing this requires H-4.
- No undo toast. Undo and Redo update the passage and status.
- The breadcrumb is not tappable. Back moves one level.
- The pager lacks a range caption. Round dates appear in the list. The chart shows totals and a zero baseline.
- Profile restore confirmation. Restoring an archived profile takes effect immediately.
- Group labels in the choosers beyond the new headings and individual labels.
- Flowing word labels omit the mark. Individual words includes covering marks and the default view repeats details below the block.
- Heat-colour distinctness. Labels identify each level, with dashed boundaries on uncovered tiles.
- Tile widths. Area tiles use 31% or 48% and word cells use 23% or 31% depending on font scale.
- Arabic unit letters د/ث, strength wording and Close/Done/Back consistency.
- Direct History-to-map navigation, extra visual axis labels, repeated reciter captions, Arabic URL layout and further unused-key cleanup.

See the [final handoff](handoff/UX-FINAL.md) for approval boundaries and the combined device checklist.

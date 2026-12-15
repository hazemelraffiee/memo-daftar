# Next steps after P0 · 2026-12-15

Read CLAUDE.md, PLAN, the [owner decisions](../DECISIONS.md#2026-12-15--hazems-post-p0-interview) and
[roadmap](../ROADMAP.md). P0 is complete. This interview changed docs only. The old local backup branch was
deleted. Never publish the old fixture or history.

Run two **attended** chat chains in separate worktrees from current main. Each arrow below is a handoff to
a focused chat. Use PRs, synchronize before merge and run the gate, CI and phase handoffs. P0.5 owns shared
workflow and README changes first, then P1 rebases to add data checks and credits. Routine green changes can
merge. Stop for Hazem on sensitive work and account actions. Keep uncleared material out of all pushed refs.

## P0.5 · contributor readiness

1. Remove Home’s 1:2 sample pending clearance, update related tests and avoid screenshots containing it.
   Follow OPEN-SOURCE-PLAN §§2–3 for bilingual README and portable CONTRIBUTING. Test clean setup to Metro.
2. → Add review guidance, conduct and security policies, forms and PR template. Apply the interim Hazem review
   policy. Obtain the project alias and independent conduct route before publishing those contacts.
   Preview forms and rehearse a synthetic accuracy report and private reporting route.
3. → Harden CI, add CODEOWNERS and Dependabot, update CLAUDE.md for PRs. Coordinate label creation before
   forms go live. Show Hazem the settings in DECISIONS, arrange Browser Access, apply and verify reporting,
   metadata and main rules. Record evidence and outstanding items in P0.5.md.

## P1 · data and verification

1. Compare licensed Hafs candidates against D-15 and A-1…A-6. Record terms, versions, hashes, permitted
   transformations, raw Git, offline app, export and screenshot rights in DATA-SOURCES. Obtain Hazem’s approval
   per source before publication. Review Quranpedia separately. Use synthetic fixtures for uncleared inputs.
2. → Reconcile DATA-MODEL with the chosen source. Retired API fields `char_type_name` and `text_qpc_hafs` are
   absent from hafsData. Preserve entire ayah bytes and separators with reviewed word offsets, including 2:181
   and all documented joins. Verify 77,429 independently. Stop on any contract mismatch. Source and license
   hizb/quarter, sajdah, simple names and revelation metadata separately where needed. Check juz’ 4 and 11.
3. → Build deterministic SQLite (pin tooling, ordering and a fixed source date for `built_at`). Verify counts,
   byte ranges, markers, font coverage and cross-checks. Import Quranpedia per MUTASHABIHAT §§2–3, check every
   ID against surah and ayah, verify 2,102 ayat / 4,307 entries / 1,349 groups for the pinned dump and tune
   computed similarity separately. Defer final mapping claims until the approved ayah table exists.
4. → Rebuild twice, review and freeze the digest by hand, prove a bad digest fails, add both verifiers to CI.
   Test app copy/open and debug counts. Record size, review evidence and release emulator comparisons in P1.md.

Keep P3 Maestro and R-29 phone evidence separate. P5 handles WAL checkpoint, launcher localization and
Arabic UI digits (keep version identifiers verbatim). Use release captures to avoid the dev banner.

# Quran accuracy review · مراجعة دقة النص والبيانات

[Report a suspected error · أبلغ عن خطأ محتمل](https://github.com/hazemelraffiee/memo-daftar/issues/new?template=1-quran-data.yml)

<div dir="rtl">
يكفي ذكر رقم السورة والآية ووصف ما لاحظته، ولو لم تعرف إصدار البيانات. لا تنسخ النص ولا تقترح تصحيحًا يدويًا.
اذكر موضع الكلمة والشاشة ومرجع حفص إن أمكن. لا تنشر بيانات شخصية أو نسخًا احتياطية.
</div>

Anyone can report in Arabic or English. Give the reference and describe the problem. A screen name
is enough if the position is unclear. No transcription, proposed correction or image is needed.
Keep private information and [security reports](../SECURITY.md) out of issues.

## Triage before feature work

1. Check reports labelled `quran-data` and `needs-triage` promptly. Record the build, data version
   (unknown is fine), reference, word position, screen, device, Android, language and text size as available.
   If a release may be affected, add `release-blocker` and hold it until resolved.
2. Reproduce on the reported build where possible. Compare the display, stored bytes and offsets,
   approved versioned source and an independent authoritative Hafs edition. Record reference links,
   versions, observations and any unresolved differences. If a source is pending, leave the finding
   open. Synthetic tests only establish mechanics.
3. Identify the first difference. Check import and boundaries for data errors, then shaping, font
   and selection for display errors. Check curated notes and group membership separately from
   computed suggestions. Editorial notes are distinct from Quran text. Discuss the selected Hafs
   edition respectfully and report source defects upstream. Record the classification and next action
   before removing `needs-triage`.

## Who can change what

Contributors can propose reproductions, tests and pipeline fixes. Only Hazem or a data steward he
explicitly designates prepares source refreshes, font changes or frozen checksum updates, each in an
isolated `data:` PR. Never hand-edit scripture, patch SQLite directly or accept automated refreshes.

Before **any push**, including forks and PR branches, document each source’s version, hash, terms,
credits and permitted uses in [DATA-SOURCES](DATA-SOURCES.md). Obtain Hazem’s explicit approval per
source for accuracy and intended uses, including public Git, transformation, offline distribution,
exports and screenshots as applicable. Derived outputs need clearance for all inputs. Until then use
labelled synthetic fixtures. Stop on any conflict with [PLAN](PLAN.md), including a proposed source change.

Under the [interim review policy](DECISIONS.md#execution-and-ownership), Hazem compares and approves
sensitive changes to Hafs text, segmentation, mapping, rendering, fonts, checksums and Arabic notes.
Record his comparison, decision and final commit SHA in the PR before merge. Repeat review after any
change to the diff or evidence. Hazem owns merge and release. A qualified independent second reviewer
is deferred. CI alone cannot establish accuracy.

## Evidence for the final diff

Include the issue, cause, old and new versions and SHA-256 hashes, commands, affected ayah and word
IDs, boundary and mapping differences, migration impact and regression tests. Explain any checksum
change. State which checks apply and identify missing evidence. The following data checks are P1
acceptance criteria for [A-1 through A-6](PLAN.md#4-accuracy-rules-non-negotiable).

- Rebuild twice from pinned inputs and compare both outputs with an independently reviewed, manually
  frozen digest. Prove a wrong digest fails. Record `pnpm gate`, `pnpm fonts:verify`,
  `pnpm quran:verify` and `pnpm mutashabih:verify` results. The current pipeline checks synthetic data
  only. See [testing instructions](TESTING.md).
- Verify 114 surahs, 6,236 ayat and end markers, 77,429 words, complete ordered byte ranges, font
  coverage and ordered page, juz’, hizb and quarter boundaries. Check juz’ 4 and 11, waqf and sajdah
  signs, basmala exceptions in surahs 1 and 9, the embedded space at 2:181 and every documented
  join or split in [DATA-SOURCES](DATA-SOURCES.md).
- Check every Quranpedia ID against surah and ayah in the approved table. For the 2026-12-12 dump
  verify 2,102 headings, 4,307 entries, 1,349 groups and 2,123 distinct referenced IDs. Review [notes and computed links](MUTASHABIHAT.md)
  separately, including credits and Arabic meaning.
- Preserve whole ayah bytes, separators, end markers and digits. Never normalize, trim, split on
  whitespace or reconstruct display text. Keep the unmodified Quran font exclusive to Quran text.
  Use UI fonts for notes. Inspect Arabic and English on the Android emulator at several sizes,
  including wrapping, selection and marks. Record written observations if images are uncleared.
- Exercise old marks after migration. Preserve `quran_data_version` and `text_snapshot` and verify
  that historical marks still display correctly.

## If an affected build shipped

Pause rollout, identify affected builds and post a scoped warning with references. Coordinate private
exposure through [security reporting](../SECURITY.md). Restore the last verified dataset or fix the
renderer, repeat review and test old marks. Ship with a higher Android versionCode, link the corrected
release in the issue and changelog, and explain the resolution before lifting the hold.

# UX

Arabic-first, RTL-correct, equally complete in English. Contract rules are in PLAN §7; this file has the details.

## 1. Screens and routes

| Screen          | Route (`src/app/`)        | Phase                | Purpose                                                                                     |
| --------------- | ------------------------- | -------------------- | ------------------------------------------------------------------------------------------- |
| Onboarding      | `onboarding.tsx`          | P3                   | Language (preselected from device), first profile                                           |
| Home            | `index.tsx`               | P3                   | Profile switcher, continue round, recent passages + mini trend, New round, weak-spots entry |
| Range picker    | `range-picker.tsx`        | P3                   | Recent · surah · juz' · hizb · quarter · page · free start/end                              |
| Pre-round tips  | `round/tips.tsx`          | P4                   | Mutashabihat in the passage (skippable)                                                     |
| Hand-over       | `round/handover.tsx`      | P3                   | "Hand the phone to the listener"                                                            |
| Listener        | `round/listen.tsx`        | P3                   | Marking                                                                                     |
| Round review    | `round/review.tsx`        | P3                   | Marks, counts, duration, vs last time                                                       |
| Passage history | `passage/[passageId].tsx` | P4                   | Trend + rounds list                                                                         |
| Weak-spots map  | `weak-spots.tsx`          | P4                   | Juz' → surah → page grid, word heatmap                                                      |
| Settings        | `settings/index.tsx`      | P0 (lang/theme) → P5 | All settings                                                                                |
| Profiles        | `settings/profiles.tsx`   | P3/P5                | Add, rename, recolor, archive, delete                                                       |
| Backup/restore  | `settings/backup.tsx`     | P5                   | Export/import `.memodaftar`                                                                 |
| About/credits   | `settings/about.tsx`      | P0 → P5              | Version, data versions, credits, privacy, repo                                              |
| Spike (dev)     | `(dev)/spike.tsx`         | P0                   | Rendering spike; dev builds only                                                            |

## 2. Main flow (text wireframes)

```
Home                          Range picker                 Hand-over               Listener
┌─────────────────────┐       ┌────────────────────┐       ┌──────────────┐        ┌───────────────────────┐
│ [● Aisha ▾]         │       │ Recent | Surah |   │       │              │        │ البقرة · ص٢ · ج١   [✕] │
│ ▶ Continue round    │──New─▶│ Juz' | Page | Free │──────▶│  Hand the    │──Go──▶ │ ...flowing ayat...   ۝ │
│ Recent passages     │ round │ start 2:1          │ (tips)│  phone to    │        │ (tap word → select)    │
│  البقرة ١–٢٠  ▂▃▅   │       │ end   2:20         │       │  the         │        │                        │
│ [ New round ]       │       │ 328 words · ~9 min │       │  listener    │        │ ● ■ ▲ ◆ ★ ≈ ⇄          │
│ [ Weak spots ]      │       │ [ Start ]          │       │  [ Start ]   │        │ ↶ ↷        [End round] │
└─────────────────────┘       └────────────────────┘       └──────────────┘        └───────────────────────┘
                                                                                             │ End
Review                                                                                        ▼
┌───────────────────────────────┐
│ 7 mistakes · 3 fewer than last │  ← counts per type (glyph + label + number)
│ 12:40                          │
│ ...passage with marks...       │  [Resume round] [Done]
└───────────────────────────────┘
```

## 3. Listener screen rules

- Passage at the top: surah header (+ basmala where a surah starts, except At-Tawbah; 1:1 is itself the basmala),
  page/juz' chip that follows scrolling. Reveal-previous / reveal-next buttons at the ends (R-22).
- Quran text: KFGQPC font, size from settings, justified, line height ≈ 2 × font size, RTL in both UI languages.
- **Selection:** tapping a word selects it (selection background + primary text color). Tapping a second word
  extends to a span (continuous highlight across words and ayat). Tapping the selected word again clears.
- **Marks:** per-type background tint (~30 % alpha of the type color) on every word of the span, plus a small glyph
  badge (●■▲◆★≈⇄) after the last word of the span, in theme-adjusted type ink and the UI font. Several marks on one word:
  the tint of the most recent mark, and one badge per type.
- **Earlier weak spots** (toggle): faint warm tint below marks, 3 levels.
- **Mutashabih marker:** small ⇄-style marker after the ayah-end ornament; tap opens a sheet (never blocks marking).
- **Bottom bar:** visible types (color + glyph + short label, ≥ 48 dp each), undo, redo, End round. If nothing is
  selected, type buttons are disabled.
- Haptic on mark. Screen stays awake. No modal confirmations while marking.

## 4. Mistake types

Single source: `src/domain/mistakeTypes.ts`; labels in `messages/*/dev.json` (moved to a `marking` namespace in P3).

| id           | Glyph | Color                    | Arabic              | English                  |
| ------------ | ----- | ------------------------ | ------------------- | ------------------------ |
| `forgot`     | ●     | `#D55E00` vermillion     | نسيان / فتح         | Forgot (prompted)        |
| `wrong_word` | ■     | `#0072B2` blue           | تبديل كلمة          | Wrong word               |
| `skipped`    | ▲     | `#CC79A7` reddish purple | إسقاط               | Skipped                  |
| `vowel`      | ◆     | `#009E73` bluish green   | خطأ في التشكيل      | Vowel error              |
| `tajweed`    | ★     | `#56B4E9` sky blue       | تجويد               | Tajweed                  |
| `hesitation` | ≈     | `#E69F00` orange         | تردد                | Hesitation               |
| `mutashabih` | ⇄     | `#7A5195` purple         | انتقال لآية متشابهة | Jumped to a similar ayah |

The table gives base colors for tints. Use theme-specific `markInk` for small glyphs and active
outlines, including when multiple marks end on the same word. Similar colors can converge under
color-vision deficiency. Keep the distinct glyphs, localized names and review counts.
Run [the color audit](TESTING.md#color-and-accessibility-p5) after changes.

## 5. RTL rules

- Direction follows the UI language; switching reloads the app after confirmation.
- Logical props only: `marginStart/End`, `paddingStart/End`, `start/end`, `borderStart*/borderEnd*`,
  `borderTopStartRadius`… ESLint bans `left/right`, `marginLeft/Right`, `paddingLeft/Right`, `border{Left,Right}*`,
  physical corner radii, `textAlign: 'left'|'right'`, `writingDirection: 'ltr'` in `src/**`.
- `textAlign: 'auto'` for UI text; Quran text is always `writingDirection: 'rtl'`.
- Direction-bearing icons (back, next, undo/redo arrows) are mirrored in RTL.
- Mixed content: English UI shows Arabic Quran text and curated notes in their own RTL blocks.

## 6. Accessibility

- Tap targets ≥ 48 dp (`tokens.minTapTarget`); spacing between words is the font's space, so the word hit area is
  the word box; the spike checks that this is accurate enough (see DECISIONS).
- UI text scales with the system font size; the Quran size is a separate setting (P5).
- Color never carries meaning alone (glyphs on types, labels on buttons).
- Every interactive element has an accessibility label from the message files; words expose their text.
- Contrast: text ≥ 4.5:1 on both themes (checked in P5).

## 7. Design tokens (`src/theme/tokens.ts`)

- **Fonts:** Quran `UthmanicHafs_V22`; UI `IBMPlexSansArabic-{Regular,Medium,SemiBold,Bold}` chosen by
  `fontFamily` (not `fontWeight`).
- **Spacing:** 4-pt scale (`xs 4, sm 8, md 12, lg 16, xl 24, xxl 32`). **Radii:** `sm 6, md 10, lg 16, pill 999`.
- **Type scale:** caption, body, title, display.
- **Palettes:** light (paper `#F7F3EA`, primary green `#1F5F4A`, gold accent `#C9A227`) and dark (`#141210`,
  primary `#6FBF9F`), with surface, surfaceAlt, text, textMuted, onPrimary, accent, border, selection and three weak-spot tint levels (`weakTint`).
- Brand placeholder: green tile, gold spine, «د». Final brand in P6.

### Individual words and accessible feedback (P54b)

The listener and review offer **Individual words** at the start of the passage list.
Each ayah retains its flowing text. The optional rows repeat only the original word
slices in the passage font. Each row gives the global word number, selection, covering
marks with endpoints and any earlier weakness level in the UI font. Rows are read-only
in review and become marking targets in Edit. With rows off, short text summaries
under each affected block identify the spans and weakness levels without color.
Selected buttons show a check. Profile namesakes have localized numbers on Home and
in the profile list. The stored names are unchanged.

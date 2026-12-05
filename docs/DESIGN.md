# Design: OT Security Self-Check (v0.1.0)

Spec for the builder. Plain HTML + CSS + TS. No framework, fonts or CDNs.

## 1. Layout (top to bottom)

1. `<a class="skip" href="#main">Skip to checklist</a>`
2. `<header>`: `<h1>OT Security Self-Check</h1>`, subtitle "Starter controls from NIST SP 800-82 Rev. 3".
3. Disclaimer banner (`role="note"`, always visible, never dismissible): **"Self-assessment aid, not a compliance determination. Not endorsed by NIST."**
4. Privacy note: "Your answers stay in this browser. Nothing is sent anywhere."
5. Overall progress: `<progress>` + text "8 of 21 done · 3 partial · 2 not applicable". Save status beside it.
6. Toolbar (`<div role="toolbar">` not needed; plain button row): Export CSV · Export JSON · Import JSON · Clear all data.
7. `<main id="main">`: one `<section aria-labelledby>` per family.
8. "Not in this control set" section, only when unknown entries exist.
9. `<footer>`: source citation and version.

## 2. Control row

Each family: `<h2>AC – Access Control</h2>` + "2 of 3 done". Each control is an `<article>`:

- `<h3>AC-2 Account Management</h3>`
- Summary `<p>` (paraphrase, from data file).
- **Status: native radio group** in `<fieldset><legend class="visually-hidden">Status for AC-2</legend>`. Options: Not started (default) · Partial · Done · Not applicable.
  Why radios over `<select>`: all four choices are visible without opening anything, current status scans at a glance, one Tab stop per group with arrow keys inside, and the legend gives screen readers context. Style labels as a segmented control; each label is the 44px hit area.
- Note: `<label for="note-AC-2">Note (optional)</label>` + `<textarea id="note-AC-2" rows="2" aria-describedby="hint-AC-2">`. Hint: "Don't include passwords, IP addresses or other plant details." Render notes via `textContent` only.

Status icons (text glyph + word, never color alone): Not started `○`, Partial `◐`, Done `✓`, Not applicable `–`. Glyphs `aria-hidden="true"`; the word carries the meaning.

## 3. UI copy

| Element | Copy |
|---|---|
| Buttons | Export CSV · Export JSON · Import JSON · Clear all data |
| Save status | "Saved" · "Saving…" · "Not saved: storage is full" |
| Import confirm (`<dialog>`) | Title "Replace your answers?" Body "This replaces all {n} answers in this browser with the {m} in {filename}. Export first if you want a copy." Buttons: **Replace answers** / Cancel |
| Clear confirm (`<dialog>`) | Title "Clear all data?" Body "This deletes every status and note saved in this browser. It can't be undone." Buttons: **Delete everything** / Cancel |
| Clear done | "All data cleared." |
| Import done | "Imported {m} answers." (+ " {k} aren't in this control set and are listed at the bottom." if k>0) |
| Bad file: not JSON | "That file isn't valid JSON. Nothing was changed." |
| Bad file: wrong schema | "That file isn't an OT Self-Check export. Nothing was changed." |
| Bad file: too big | "That file is over 1 MB. Nothing was changed." |
| Storage full | "Your browser's storage is full, so recent changes aren't saved. Export JSON now to keep them." |
| Storage unavailable | "This browser is blocking storage. Your answers will be lost when you close the tab. Export JSON to keep them." |
| Empty state (nothing marked) | "Nothing marked yet. Pick a status for any control to start. Your work saves automatically." |
| Unknown section | `<h2>Not in this control set</h2>` "These answers came from a different control set. They're kept but not counted." |
| Footer | "Controls selected from SP 800-53 Rev. 5 for OT use, with guidance from NIST SP 800-82 Rev. 3 (September 2023). Summaries paraphrased. Read the source: [nvlpubs.nist.gov link]. v0.1.0" |

Cancel is always the default focused button in dialogs. Errors use `role="alert"`; successes use the polite live region.

## 4. Visual

Font: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`; 16px base, line-height 1.5. Spacing scale 4/8/16/24px. Max content width 72rem.

| Token | Light | Ratio on bg | Dark | Ratio on bg |
|---|---|---|---|---|
| `--bg` | #ffffff | — | #121212 | — |
| `--surface` | #f5f5f5 | — | #1e1e1e | — |
| `--text` | #1a1a1a | 17.4:1 | #e8e8e8 | 15.3:1 |
| `--muted` | #555555 | 7.5:1 (6.8 on surface) | #b0b0b0 | 8.6:1 (7.7 on surface) |
| `--accent` (links, focus, primary btn) | #0b57d0 | 6.4:1; white on it 6.4:1 | #8ab4f8 | 8.9:1; #121212 on it 8.9:1 |
| `--border` (inputs, 3:1 non-text) | #767676 | 4.5:1 | #8a8a8a | 5.4:1 |
| `--danger` | #b3261e | 6.5:1; white on it 6.5:1 | #f2b8b5 | 11.0:1 |
| `--done` | #1e6b34 | 6.6:1 | #7fd18b | 10.2:1 |
| `--partial` | #8a5300 | 6.3:1 | #f0c062 | 11.1:1 |
| `--banner-bg` | #fff4ce (text 15.8:1) | — | #3a3000 (text 10.7:1) | — |

Not started / N/A use `--muted`. Dark mode via `@media (prefers-color-scheme: dark)`; set `color-scheme: light dark`. "Delete everything" uses `--danger` background. Respect `prefers-reduced-motion` (no transitions).

## 5. Responsive

- **375px:** single column, 16px side padding. Toolbar wraps to a 2×2 grid of full-width buttons. Status radios become a 2×2 grid. Textarea full width. No horizontal scroll at 320px.
- **1280px:** centered 72rem column. Toolbar in one row, right-aligned beside progress. Status radios in one row of four; note textarea below at full row width.
- Breakpoint: `@media (min-width: 48rem)`.

## 6. Accessibility checklist (WCAG 2.1 AA)

- [ ] One `h1`; `h2` per family; `h3` per control. No skipped levels.
- [ ] Every radio group has a `fieldset` + `legend`; every textarea has a `<label>` and `aria-describedby` hint.
- [ ] Tab order: skip link → toolbar → family 1 controls (status group, then note) → … → footer. No positive `tabindex`.
- [ ] Visible focus: `outline: 3px solid var(--accent); outline-offset: 2px` on `:focus-visible`, at least 3:1 against bg.
- [ ] All targets ≥ 44×44px (buttons, radio labels, file-picker button).
- [ ] One `aria-live="polite"` region for save status and success messages; progress text updates there, throttled to once per change, not per keystroke.
- [ ] Errors in `role="alert"`.
- [ ] Confirms use native `<dialog>` with `showModal()`; Esc cancels; focus returns to the button that opened it.
- [ ] Import uses a visually hidden `<input type="file" accept="application/json,.json">` triggered by the labelled button.
- [ ] Status never shown by color alone (glyph + word).
- [ ] Text contrast ≥ 4.5:1, UI borders ≥ 3:1 (see table), in both themes.
- [ ] Usable at 200% zoom and 320px width without horizontal scroll.
- [ ] `<html lang="en">`, page `<title>` "OT Security Self-Check".

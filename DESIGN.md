---
name: "DecisionGuard — Precision Drift & Provenance System"
description: "Linear-grade neutral zinc and electric indigo design system for DecisionGuard: Jira Decision Ledger, Rovo Decision Archaeologist, and rovo:mcp Drift Gate."
---

## Overview

DecisionGuard brings architectural memory and pre-code guardrail clarity into Jira, Rovo, and AI coding agents. Its interface is engineered like a modern developer tool—pure neutral zinc surfaces, hairline `1px` borders, crisp typographic hierarchy, and unmistakable semantic drift signals.

- **Brand personality:** Sharp, forensic, and developer-native. Zero decorative warmth or SaaS clutter.
- **Target audience:** Product engineering squads, staff engineers, and architecture reviewers working across Jira issues (`MOBL-59`), Confluence ADRs (`ADR-001`), and IDE coding agents (`Cursor`, `Claude`) via `rovo:mcp`.
- **Design style:** High-contrast neutral zinc (`#FAFAFA` / `#FFFFFF` in Jira issue panels, `#09090B` / `#18181B` in IDE/terminal and demo endcards) with a single **Electric Indigo** (`#4F46E5` / `#818CF8`) action accent and `tabular-nums` monospace metadata.

## Brand & Logo

All logo assets live in `assets/`.

| Asset | Use |
| --- | --- |
| `assets/logo.png` | Primary dark lockup (glyph + `DecisionGuard` wordmark on `#09090B`) for dark surfaces, covers, and demo endcards. |
| `assets/logo-gate-brackets.png` | Light-surface lockup (bracket glyph + indigo core on white) for `#FAFAFA` / `#FFFFFF` surfaces. |
| `assets/logo-split-monolith.png` | Alternate dark lockup for secondary brand moments; never use two dark lockups side by side. |
| `assets/logo-icon.svg` / `assets/logo-icon.png` | 512×512 app icon (dark rounded square, white glyph, indigo node) used by the Forge manifest, module icons, and README. |

- **Ground:** Match the lockup to its background—dark lockup on `#09090B`/`#18181B`, gate-brackets lockup on light neutral surfaces. Never place the dark lockup on a light canvas.
- **Clear space:** Keep at least the glyph height of empty space on all sides of the lockup; keep at least 25% of the icon width around the app icon.
- **Minimum size:** Digital lockup ≥ `160px` wide; app icon ≥ `24px`.
- **Lockup with wordmark:** Pair the glyph with `DecisionGuard` set in DM Sans Bold (`700`), sentence-style casing with the internal capital `G`, white on dark or `#09090B` on light.
- **Don't:** Recolor, stretch, crop, rotate, outline, add glow/shadow/gradients to the logo, or replace the indigo node with a status color.

## Colors

Pure, un-tinted neutral **Zinc** surfaces eliminate background muddiness so **Electric Indigo** (`#4F46E5`) actions and semantic drift statuses pop immediately. Status tokens remain strictly separated: **Crimson** (`#DC2626`) for ADR contradictions, **Amber** (`#B45309`) for drift warnings, and **Emerald** (`#16A34A`) for verified MCP gates.

- **Never rely on color alone:** Every contradiction, warning, or verified gate badge pairs its semantic color with an explicit icon and status label (e.g., `Contradicts ADR-001`, `Drift Risk`, `Gate Passed`).

```yaml
colors:
  success: "#16A34A"
  on-success: "#272727"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#4F46E5"
    on-primary: "#FFFFFF"
    primary-container: "#EEF2FF"
    on-primary-container: "#3730A3"
    secondary: "#52525B"
    on-secondary: "#FFFFFF"
    secondary-container: "#F4F4F5"
    on-secondary-container: "#18181B"
    tertiary: "#0284C7"
    on-tertiary: "#131313"
    tertiary-container: "#E0F2FE"
    on-tertiary-container: "#075985"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEF2F2"
    on-error-container: "#991B1B"
    background: "#FAFAFA"
    on-background: "#09090B"
    surface: "#FAFAFA"
    surface-dim: "#E4E4E7"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F4F4F5"
    surface-container: "#E4E4E7"
    surface-container-high: "#D4D4D8"
    surface-container-highest: "#A1A1AA"
    on-surface: "#09090B"
    surface-variant: "#F4F4F5"
    on-surface-variant: "#52525B"
    outline: "#71717A"
    outline-variant: "#E4E4E7"
    inverse-surface: "#18181B"
    inverse-on-surface: "#FAFAFA"
    inverse-primary: "#818CF8"
  dark:
    primary: "#818CF8"
    on-primary: "#09090B"
    primary-container: "#312E81"
    on-primary-container: "#E0E7FF"
    secondary: "#A1A1AA"
    on-secondary: "#09090B"
    secondary-container: "#27272A"
    on-secondary-container: "#FAFAFA"
    tertiary: "#38BDF8"
    on-tertiary: "#09090B"
    tertiary-container: "#0C4A6E"
    on-tertiary-container: "#E0F2FE"
    error: "#F87171"
    on-error: "#09090B"
    error-container: "#7F1D1D"
    on-error-container: "#FEE2E2"
    background: "#09090B"
    on-background: "#FAFAFA"
    surface: "#09090B"
    surface-dim: "#09090B"
    surface-bright: "#27272A"
    surface-container-lowest: "#000000"
    surface-container-low: "#111114"
    surface-container: "#18181B"
    surface-container-high: "#27272A"
    surface-container-highest: "#3F3F46"
    on-surface: "#FAFAFA"
    surface-variant: "#18181B"
    on-surface-variant: "#A1A1AA"
    outline: "#71717A"
    outline-variant: "#27272A"
    inverse-surface: "#FAFAFA"
    inverse-on-surface: "#18181B"
    inverse-primary: "#4F46E5"
```

## Typography

A focused two-family developer type system built for high-signal scanning:

- **Headline & Body (`DM Sans`):** Crisp geometric neo-grotesque with tight negative tracking on headings and clean legibility across Jira issue panels, Rovo reasoning threads, and confirmation modals.
- **Monospace (`JetBrains Mono`):** Dedicated identifier and code voice for issue keys (`MOBL-59`, `MOBL-69`), ADR IDs (`ADR-001`), MCP tool names (`get_decision_context`, `check_decision_conflict`), timestamps, and numeric counts with `tabular-nums`.

```yaml
typography:
  display-md:
    fontFamily: "DM Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.75px
  display-md-mobile:
    fontFamily: "DM Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "DM Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.4px
  headline-sm:
    fontFamily: "DM Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "DM Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 21px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

DecisionGuard adapts across two primary contexts: **Jira Issue Panels** (compact 360px–440px sidebars or 720px–960px detail drawers) and **Full-Width Governance Consoles** (12-column fixed-max-width 1200px grid with 16px gutters). A strict 4px/8px base rhythm separates internal component padding (`4px`, `8px`, `12px`) from structural card and section gaps (`16px`, `24px`, `32px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is established through **crisp `1px` hairline borders** (`outline-variant` `#E4E4E7` in light, `#27272A` in dark) and clean tonal contrast.

- **Base canvas:** `surface` (`#FAFAFA` light / `#09090B` dark).
- **Specification cards & ledger rows:** `surface-container-lowest` (`#FFFFFF` light / `#000000` dark) with a `1px` `outline-variant` border.
- **Evidence quotes & MCP payloads:** Recessed `surface-container-low` (`#F4F4F5` light / `#111114` dark) with a `3px` left accent rule (`error` for contradictions, `primary` for provenance).
- **Floating popovers & confirmation toasts:** Elevated `surface-container-lowest` with a subtle ambient shadow (`0 8px 24px rgba(9, 9, 11, 0.08)`).

## Shapes

Crisp, modern developer-tool geometry.

- **Cards, ledger panels, and modals:** `8px` (`lg`).
- **Buttons, inputs, and MCP code blocks:** `6px` (`md`).
- **Status badges & ADR tags:** `4px` (`DEFAULT`) for archival IDs (`ADR-001`, `MOBL-59`) and `9999px` (`full`) for compact live-status pills.

```yaml
rounded:
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is mechanical, crisp, and restrained—matching the precision of an engineering ledger.

- **Interactive state changes:** `100ms` `ease-out`.
- **Evidence drawers & Rovo reasoning panels entering:** `200ms` `cubic-bezier(0.2, 0, 0, 1)`.
- **Toast confirmations (`Review task created: MOBL-69`):** `200ms` enter, `150ms` exit.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Forensic, concise, and actionable. State what happened, which decision it touches, and the exact next human action.
- **Capitalisation:** Sentence case for all headings, buttons, and labels (`Contradicts ADR-001`, `Create review task`, `Check decision conflict`).
- **Terminology:** Always use **Decision Ledger**, **Standing ADR**, **Drift Gate**, and **Review Task**.
- **Button & action labels:** Verb + specific object (`Approve & create review task`, `Ask Decision Archaeologist`).
- **Identifiers & numbers:** Render all issue keys (`MOBL-59`), ADR IDs (`ADR-001`), and timestamps in monospace with `tabular-nums`.

## Components

The live Forge panels use Atlassian UI Kit 2 primitives; apply these token recipes to all custom surfaces, slide decks, demo endcards, and generated artifacts.

- **Button**
  - `button-primary`: `primary` fill (`#4F46E5` light / `#818CF8` dark), `on-primary` label, `6px` radius, `label-lg`, `8px 12px` padding.
  - `button-with-icon`: same geometry, leading `16px` icon, `8px` gap; label stays verb + object.
  - `button-icon`: square `32px` hit area, `6px` radius, `outline-variant` border; use only for secondary icon actions.
- **Badge**
  - `badge-dot`: `9999px` pill, `surface-container-low` fill, `1px` `outline-variant` border, `12px` semantic dot, `label-sm` text.
  - `badge-numeric`: `4px` radius, monospace count (`mono-sm`), `tabular-nums`; pairs with an icon and label so status never depends on color alone.
- **Card**
  - `card-elevated`: `surface-container-lowest`, `1px` `outline-variant`, `8px` radius, `16px` padding.
  - `card-action`: elevated card with a `3px` left accent rule (`error` contradiction / `primary` provenance) and a primary verb-object action footer.
  - `card-interactive`: hover/focus border shifts to `outline` in `100ms`; no lift transform.
- **Toast**
  - `toast-success`: elevated `surface-container-lowest`, `8px` radius, ambient shadow, `100ms` exit; cites the created key (`Review task created: MOBL-69`) as a link.
- **Typography**
  - `typography-display`: `display-md` / `display-md-mobile`, DM Sans `700`, `-0.75px` tracking.
  - `typography-body`: `body-md` / `body-sm`, DM Sans `400`.
  - `typography-label`: `label-lg` / `label-sm`, DM Sans `600`; identifiers in `mono-md` / `mono-sm` JetBrains Mono with `tabular-nums`.

## Do's and Don'ts

- **Do** pair every contradiction, warning, and verified gate with an icon and explicit label (`Contradicts ADR-001`, `Drift Risk`, `Gate Passed`).
- **Do** render issue keys, ADR IDs, MCP tool names, and timestamps in JetBrains Mono with `tabular-nums`.
- **Do** use Electric Indigo only for primary actions, active selections, and provenance rules; keep semantic statuses separate.
- **Do** cite the source for every claim (ADR link, issue key, or Confluence page) and keep the human approval click explicit.
- **Don't** rely on color alone, add decorative gradients/glows/sparkles, or introduce tinted neutral surfaces that muddy the zinc palette.
- **Don't** place the dark logo lockup on light surfaces or recolor/rework the indigo node.
- **Don't** claim an agent wrote to Jira on its own—`Approve & create review task` is the human-approved write path.

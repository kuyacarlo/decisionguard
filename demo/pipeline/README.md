# Demo pipeline — DecisionGuard

Working capture + edit pipeline lives in the monorepo (shared tooling, auth state, raw footage):

```
~/projects/codegeist-2026/demo/browser/
  .auth/jira-user.json     # Playwright storageState (Atlassian SSO, refresh when expired)
  record-demo12.mjs        # canonical record script (copy in ./pipeline/ for reference)
  video/raw12.webm         # raw take used for v7
  video/beats12.json       # beat timestamps + element rects
```

## Re-record

```bash
cd ~/projects/codegeist-2026/demo/browser
node record-demo12.mjs   # → video/rawNN.webm + beatsNN.json
```

Script: Playwright + `playwright-core` (chromium from `~/.cache/ms-playwright`), headless, 1440×1000, `recordVideo`. Injects a fake cursor dot and hides the native cursor (known tell — see below). Beats: title dwell → scroll to Decision Ledger panel → wait for scan → flag → evidence → **real click** on Approve → "Review task created: MOBL-60" toast.

## Edit (v7 recipe)

1. Pixel-diff raw take to find layout shifts; trim dead load time. Sidebar collapse lands ~18.0s in raw12 — cut before it.
2. Crop `1440:810:0:50` (16:9 native — NEVER upscale).
3. Beats at **1.0× real-time** (slow-mo reads unnatural).
4. Center on `#0d0e12` canvas 1920×1080, hairline `white@0.08` border. No window chrome, no opening slate (both rejected).
5. Highlights = amber marker **underline bars** `#fbbf24` under each element, 0.25s alpha fades via `geq` on a small color clip + `overlay`. Never drawbox borders, never color washes.
6. Endcard: `assets/logo-full-1120.png` centered, 2.6s, fade in/out.
7. Output: `demo/video/decisionguard-demo-v7.mp4` — silent; user narrates.

Full feedback log + narration table: `../PITCH-OUTLINE.md`.

## Known tells / TODO

- Fake glowing cursor dot + hidden native cursor baked into footage — fix at record time (leave native cursor visible) on next take.
- Panel header shows "**Decision Ledger DEV**" — dev install still live on site; verify prod-only before final.
- Auth cookies expire (~days–weeks); if record lands on login page, redo `storageState` login.

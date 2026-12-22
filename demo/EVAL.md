# EVAL — DecisionGuard demo video acceptance gates

Specialized version of `docs/DEMO-EVAL.md` (shared G1–G4 + auto-fail list). A demo is DONE only when every gate passes.

**App under test:** Decision Ledger (`jira:issuePanel` on MOBL project + global page) + Rovo `Decision Archaeologist` agent (`rovo:agent`) + `rovo:skill` + `rovo:action` + `rovo:mcp` (`check-decision-conflict`, `get-decision-context`) + seeder. Prod **`v4.2.0`** live on `https://one-atlas-wywx.atlassian.net` (`ari:cloud:ecosystem::app/cc0353fc-a604-4453-a7bd-2cad46c6f237`). Demo issues: **`MOBL-59`** (contradicts `ADR-001`; approve created **`MOBL-69`** on camera in `v8`) and **`MOBL-58`** (green `Supports`).

**Latest cut:** `demo/video/decisionguard-demo-v8.mp4` — **35.3s**, `1920×1080`, H.264 `yuv420p`, `30fps`, silent (no audio track), `1.16 MiB` (verified 2026-12-20).

## G1 — App works live

- [x] `forge lint` clean (0 issues); prod **`v4.2.0`** deployed & installed on `one-atlas-wywx.atlassian.net`
- [x] Seed Demo Context works; seeded context live (`ADR-001` page `3244036` + `MOBL-58`/`MOBL-59`)
- [x] Panel shows verdict + cited evidence (`ADR-001`, owner, date, `via Teamwork Graph`, `Contradicts`) — verified live & in `v8`
- [x] Approve & create review task → real Jira task + toast `Review task created: MOBL-69` — verified on camera in `v8` (rehearsal: `MOBL-68`; v7: `MOBL-60`)
- [x] Clean-state check: `MOBL-58` renders green **`Supports`** (`via Teamwork Graph`) — verified live, in `v8`, and in `assets/gallery/03-panel-clean.png`
- [x] **No `DEV` badge** in final footage or gallery PNGs — verified on prod `v4.2.0` (`hasDevBadge: false`)
- [x] `pnpm test` green — **79/79** tests passing (`node --test test/*.test.mjs`, 2026-12-20)

## G2 — Capture

- [x] Playwright `recordVideo` take at native `1920×1080` (`deviceScaleFactor: 1`, CSS `zoom: 1.35` to avoid Chromium dsf=1.5 letterbox bug) + `demo/pipeline/beats-v8.json`
- [x] Auth via `storageState` (`demo/browser/.auth/jira-user.json`) — logged-in user, NOT login page
- [x] Every scripted action REAL: panel load, `Approve & create review task` → `MOBL-69`, `Ask the agent` → Rovo cited ADR-001 answer, `MOBL-58` `Supports`
- [x] No layout shifts or dead holds inside kept range (bridge wait + ~12s LLM thinking pause cleanly trimmed via ffmpeg `concat`)
- [x] **No fake glowing cursor dot** — native cursor path only, zero injected dot CSS
- [~] External `rovo:mcp` endpoint — declared in `manifest.yml`, **NOT shown in `v8`**; returned HTTP 404 before HITL org-admin opt-in toggle. Narration cues explicitly do NOT claim an MCP call is on camera.

## G3 — Demo beats: pass/fail checkpoints

| # | Beat | Pass condition | Status (`v8`, 2026-12-20) |
|---|---|---|---|
| B1 | Cold open on product | Opens directly on `MOBL-59` + Decision Ledger flagging contradiction vs `ADR-001` — no slate, no window chrome | **PASS** (`0:00.0–0:08.1`) |
| B2 | Flag cites source | Red banner + `ADR-001: Reject stateless tokens for auditability`, `via Teamwork Graph`, `Contradicts`, owner, date, source links | **PASS** (`0:00.0–0:08.1`) |
| B3 | Human approves | Real click → `Creating…` → `Review task created: MOBL-69` | **PASS** (`0:08.1–0:15.0`) |
| B4 | Agent "Ask why" | Real `Ask the agent` click → Rovo `Decision Archaeologist` returns cited `ADR-001`, date `2026-12-05`, `contradicts (High confidence)`, conflict rationale, owner `JC Santos` | **PASS** (`0:15.0–0:28.5`) |
| B5 | Clean state | `MOBL-58` renders green `Supports` (`via Teamwork Graph`) | **PASS** (`0:28.5–0:32.8`) |
| B6 | Endcard | Crisp `logo-full-1120.png` fade-in/out on `#0d0e12` — visible, NOT blank black | **PASS** (`0:32.8–0:35.3`) |
| B7 | MCP drift gate (optional) | Terminal `check-decision-conflict` verdict | **SKIPPED** (HITL admin opt-in required; HTTP 404 before toggle) |

## G4 — Edit & visual QA gates

- [x] **Silent cut** (no audio stream confirmed by `ffprobe`) + `demo/PITCH-OUTLINE.md` narration cues — NO TTS, no burned captions
- [x] **16:9 full-bleed native `1920×1080`**, never upscaled, zero 44% dark border matte
- [x] **1.0× real-time** — no slow-mo/retiming
- [x] No drawbox borders, no color washes, no window chrome, no opening slate, no mid-demo title cards
- [x] Working **2.5s** logo endcard (`logo-full-1120.png` on `#0d0e12`) verified visually in extracted keyframe `f05_endcard.png` and `VideoOptions` pass
- [x] Duration **35.3s** (target 35–55s sample/demo cut; ≤3:00 Devpost cap)
- [x] All 5 gallery PNGs (`assets/gallery/01-cover.png` .. `05-architecture.png`, `1500×1000` 3:2) inspected via `read_file`; `02`, `03`, `04` regenerated unclipped with `demo/pipeline/build-gallery.py` (fixed left/right edge cropping and sibling app leak on `03`)

## G5 — Handoff artifacts

- [x] `demo/video/decisionguard-demo-v8.mp4` — **uncommitted** (gitignored per G5)
- [x] `demo/PITCH-OUTLINE.md` — exact timestamps matching `v8` beats
- [x] `demo/pipeline/` reproducible scripts (`record-v8.mjs`, `record-mobl58.mjs`, `compose-v8.sh`, `build-gallery.py`, `beats-v8.json`)
- [x] Docs reconciled: `docs/SUBMISSION.md`, `docs/ROADMAP.md`, `AGENTS.md`

## Remaining HITL items (outside agent scope)

- User voice narration recording + mux onto `decisionguard-demo-v8.mp4` + public YouTube upload
- Developer Console shareable install link ("Start sharing your app")
- Optional org-admin Connected Apps toggle to enable external `rovo:mcp` (currently HTTP 404)
- Devpost form submission + eligibility confirmations

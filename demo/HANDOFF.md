# Demo handoff — DecisionGuard (project 1)

**Status:** sample cut delivered — `demo/video/decisionguard-demo-v7.mp4` (20.5s, silent, user narrates). Panel-arc only; NOT the full submission video yet.

**Eval gates:** `~/projects/codegeist-2026/docs/DEMO-EVAL.md` — run G1–G4 before calling anything done.

## What's left for the full video (per docs/DEMO.md spec, ≤3:00)

1. **Missing beats — need new captures** (not in raw12):
   - Rovo agent "Ask why was this decided?" with cited answer
   - MCP terminal beat: scripted `check_decision_conflict` call (asciinema per `docs/DEMO-PIPELINE.md`)
   - Optional: install → Seed Demo Context cold-open (<90s claim)
2. **Re-record clean:** next take should leave the NATIVE cursor visible (fake dot + hidden cursor is the known "agent-generated" tell). Patch `record-demo12.mjs` → `record-demo13.mjs`: remove the `addInitScript` cursor injection + `cursor:none` styles.
3. **Site hygiene:** "Decision Ledger DEV" badge on panel = dev install still live — uninstall dev or confirm prod-only before final take.
4. **Narration:** user records voice; mux per outline timings in `PITCH-OUTLINE.md`.
5. **Full assembly:** extend v7 recipe (see `pipeline/README.md`) — sell (0:15) → 3 feature beats (~25s each) → explanation → declarations/CTA.

## Pointers

- Capture rig + auth + raws: `~/projects/codegeist-2026/demo/browser/` (`.auth/jira-user.json`, `record-demo12.mjs`, `video/raw12.webm`, `beats12.json`)
- Edit recipe + feedback log: `PITCH-OUTLINE.md`, `pipeline/README.md`
- App docs: `docs/DEMO.md` (video spec), `docs/SUBMISSION.md` (Devpost copy)

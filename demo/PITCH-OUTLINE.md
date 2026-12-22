# PITCH OUTLINE — DecisionGuard v8 silent demo cut (35.3s)

Video: `demo/video/decisionguard-demo-v8.mp4` — silent (no audio track), **35.3s**, `1920×1080`, H.264 `yuv420p`, 30fps, `1.0×` real-time, `1.16 MiB` (uncommitted per G5). Full-bleed live Jira capture (`prod v4.2.0` on `one-atlas-wywx.atlassian.net`) — NO dark matte border, NO window chrome, NO opening slate, NO `DEV` badge, NO fake glowing cursor dot.

Logo assets: `projects/decisionguard/assets/` — `logo.svg` (mark), `logo-full.svg` (lockup), `logo-512.png`, `logo-full-1120.png`.
Narrate over it; record voice separately and mux with `ffmpeg -i decisionguard-demo-v8.mp4 -i voice.wav -c:v copy -c:a aac out.mp4`, or narrate live for Devpost.

## Narration cues (exact `v8` timestamps)

| Time | On screen | Say |
|---|---|---|
| 0:00.0–0:08.1 | `MOBL-59` cold open + `Decision Ledger` flagging `1 possible contradiction(s)`, `via Teamwork Graph`, `ADR-001: Reject stateless tokens for auditability`, red `Contradicts` badge, evidence links | *"Your team already rejected stateless JWTs last month — but new tickets keep proposing them. DecisionGuard puts a Decision Ledger on every Jira issue, checks standing Confluence ADRs via Teamwork Graph, and flags contradictions with cited sources."* |
| 0:08.1–0:15.0 | Real click on **Approve & create review task** → `Creating…` → **`Review task created: MOBL-69`** | *"The agent proposes, a human decides. One click creates a real Jira review task — here, MOBL-69."* |
| 0:15.0–0:18.0 | Real click on **Ask the agent** → `Opening…` | *"Need the full story? Ask the Decision Archaeologist right from the issue panel."* |
| 0:18.0–0:20.5 | Rovo drawer opens live on `MOBL-59` (bridge warm-up trimmed) | *"Rovo opens directly in context on MOBL-59…"* |
| 0:20.5–0:28.5 | **Decision Archaeologist** renders cited answer: `ADR-001`, `Last Updated: 2026-12-05`, `Relation: contradicts (High confidence)`, `Why it conflicts`, `Suggested Action: JC Santos` (~12s LLM thinking pause trimmed) | *"…and explains why it conflicts, citing ADR-001, the rejected terms, last updated date, and the owner — zero invented history."* |
| 0:28.5–0:32.8 | Clean cut to **`MOBL-58`** showing green **`Supports`** badge (`via Teamwork Graph`, `ADR-001`) | *"Aligned tickets pass cleanly with a green Supports verdict and the same source links — never always-flag."* |
| 0:32.8–0:35.3 | Crisp **DecisionGuard** logo fade-in/out endcard on `#0d0e12` | *"DecisionGuard — Decisions, enforced. Apps for Software Teams."* |

## Honest scope note for narration

- Do **NOT** claim an external Cursor/Claude MCP call is shown in this cut — `rovo:mcp` (`check-decision-conflict`, `get-decision-context`) is declared in `manifest.yml`, and external MCP access requires an org-admin opt-in toggle (HITL; endpoint returned HTTP 404 before opt-in as of Dec 20). Mention it only as an optional capability/architecture fact if desired.

## Revision notes (`v7` → `v8`, 2026-12-20)

- **Upgraded from 20.5s panel-only `v7` → 35.3s full-arc `v8`** adding live Rovo `Decision Archaeologist` answer + clean `MOBL-58` `Supports` verdict.
- **Removed every v7 tell:** zero `DEV` badge (`prod v4.2.0`), zero fake glowing cursor dot, zero dark border matte (full-bleed `1920×1080` via `zoom: 1.35`), and **fixed the blank endcard** (`logo-full-1120.png` pre-composited onto flat `#0d0e12` before fade).
- **Re-recorded live:** real `Approve & create review task` click created **`MOBL-69`** on camera (rehearsal take created `MOBL-68`; earlier v7 created `MOBL-60`).
- **Pipeline scripts:** `demo/pipeline/record-v8.mjs`, `demo/pipeline/record-mobl58.mjs`, `demo/pipeline/compose-v8.sh`, `demo/pipeline/build-gallery.py`, `demo/pipeline/beats-v8.json`.

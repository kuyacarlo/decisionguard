# AGENTS.md — DecisionGuard (project 1 of 3)

Forge app: **Decision Ledger on Jira issues + Rovo decision-archaeologist + rovo:mcp drift gate for coding agents.**
Category: **Apps for Software Teams**. Primary entry — highest research score (24/25).

## Read order

1. `/docs/CONSTRAINTS.md` (shared root) — hackathon-level guardrails, kill criteria, HITL
2. `docs/CONSTRAINTS.md` (this dir) — project-specific limits
3. `docs/ROADMAP.md` — tiers and dates (MVP freeze Dec 10, hard freeze Dec 19)
4. `docs/PRD.md` — problem, scope, data contracts
5. `docs/ARCHITECTURE.md` — modules, verified platform facts
6. `docs/DEMO.md` + `docs/SUBMISSION.md` — video spec + Devpost copy

## Shared resources (repo root)

- `docs/REQUIREMENTS.md` — verified hackathon rules
- `docs/FORGE-VERIFY.md` — confirmed Forge/TWG/Rovo manifest syntax & scopes
- `docs/ENVIRONMENT.md` — toolchain (forge CLI 14.2.0, pnpm only, Node PATH caveat)
- `docs/DEMO-PIPELINE.md` — automated recording pipeline
- `docs/DECISION.md` — why this product won the research merge

## Project rules

- Scope frozen at 3 features (see project CONSTRAINTS.md). No fourth feature.
- pnpm only. Forge commands may need `PATH="/home/linuxbrew/.linuxbrew/bin:$PATH"`.
- One Forge app = one manifest; this project deploys independently of sibling projects but shares the provisioned site.
- HITL items (forge login, site provision, Devpost submit) flagged to human, never faked.

## Workflow

Use **poteto-mode** (`/home/kaoru/.agents/skills/poteto-mode/SKILL.md`) for build work — its subagent rules and verification principles apply. Follow the goat's workflows in monorepo-root `references/winning-hackathon-manual.md`: docs are the shared memory, QA > dev, 2–3 strong features only.

## Handoff state (2026-12-20)

- **Done:** Prod **`v4.2.0`** live on `https://one-atlas-wywx.atlassian.net` (`ari:cloud:ecosystem::app/cc0353fc-a604-4453-a7bd-2cad46c6f237`). `79/79` unit tests pass; `forge lint` 0 issues; zero `DEV` badge. Live `MOBL-59` contradiction (`ADR-001`, `via Teamwork Graph`), real `Approve & create review task` click (**`MOBL-69`** created on camera; rehearsal `MOBL-68`), live Rovo `Decision Archaeologist` cited answer, and `MOBL-58` green `Supports` all verified. All 5 `1500×1000` (3:2) gallery PNGs in `assets/gallery/` verified unclipped (`02`/`03`/`04` rebuilt cleanly via `demo/pipeline/build-gallery.py`). Judge-grade silent **`demo/video/decisionguard-demo-v8.mp4`** (`35.3s`, `1920×1080`, H.264 `yuv420p`, `30fps`, `1.16 MiB`, crisp `#0d0e12` logo endcard) recorded & visually verified. Docs reconciled (`demo/PITCH-OUTLINE.md`, `demo/EVAL.md`, `docs/SUBMISSION.md`, `docs/ROADMAP.md`).
- **Caveat:** External `rovo:mcp` endpoint returned HTTP 404 prior to HITL org-admin opt-in toggle — `docs/SUBMISSION.md` leads with **Best Agents** (alt: **Best Teamwork Graph integration**).
- **Remaining (HITL):** User narration + mux onto `decisionguard-demo-v8.mp4` + public YouTube upload; Developer Console install link; optional admin toggle for external MCP; public repo sync & Devpost submit.

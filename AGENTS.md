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

Use **poteto-mode** (`/home/kaoru/.agents/skills/poteto-mode/SKILL.md`) for build work — its subagent rules and verification principles apply. Follow the goat's workflows in `winning-hackathon-manual.md` (root): docs are the shared memory, QA > dev, 2–3 strong features only.

## Handoff state (2026-12-06)

- **Done:** all planning docs (PRD, ARCHITECTURE, ROADMAP, CONSTRAINTS, DEMO, SUBMISSION with locked tagline + full Devpost copy).
- **Blocked on:** human `forge login` (`forge login -u <email> -t <token> --non-interactive` works) + `forge site provision`.
- **Next action when unblocked:** Tier 0 — `forge create` scaffold per `docs/ARCHITECTURE.md` module plan + `docs/FORGE-VERIFY.md` syntax, then TWG spike (kill checkpoint Dec 8 EOD).
- **Schedule:** MVP freeze Dec 10 · first Devpost submission Dec 15 · hard freeze Dec 19.

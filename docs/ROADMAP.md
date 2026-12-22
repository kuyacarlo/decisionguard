# ROADMAP — DecisionGuard

Tiered plan. Constraints and kill criteria live in `CONSTRAINTS.md` — this file is the what/when, that file is the rules.

## Product thesis (one paragraph)

Software teams keep breaking or re-arguing old choices because decisions live in Confluence ADRs while work happens in Jira, and nothing checks new work against standing decisions. DecisionGuard puts a Decision Ledger on every Jira issue (what decisions it touches, who owns them, where it contradicts), a Rovo agent that answers "why was this decided?" with citations, and an MCP drift gate so coding agents (Cursor, Claude) check org constraints before writing code.

## Tier 0 — Foundation (Dec 6–9)

Goal: environment proven, TWG answer known, scaffold standing. **No product features.**

- [x] Forge CLI installed, `forge login` done (HITL) — ⚠️ credentials file missing as of Dec 7, re-login needed (see BUILD-STATUS.md)
- [x] Trial Cloud site with Rovo provisioned (HITL) — live: one-atlas-wywx.atlassian.net
- [x] Forge app scaffolded: manifest with Jira issue panel + Confluence context + `rovo:agent`/`rovo:action`/`rovo:skill`/`rovo:mcp` modules declared
- [x] TWG spike: named `company_operation` queries for ADR↔issue edges; scope list confirmed; rate-limit behavior noted — **PASSED Dec 7** (owners/contributors/PR/goals queries verified live; no issue↔page curated edge exists → REST does linking, TWG enriches)
- [x] REST fallback path proven: Jira issue → linked Confluence pages via standard REST — verified end-to-end via live-site stub (see BUILD-STATUS.md)
- [x] **Dec 8 EOD kill checkpoint** — TWG ALIVE, bonus claim retained
- [x] "Seed Demo Context" script designed + implemented (idempotent, multi-project fallback, partial-seed resume)

## Tier 1 — MVP (Dec 10 freeze)

Goal: the smallest loop that demos the thesis end-to-end on a fresh site.

- [x] Issue-panel Decision Ledger: list of related ADRs/decision pages + owner + contradiction flag (TWG-first, REST fallback) — code complete, live-verified via stub; panel render pending deploy
- [x] "Ask the agent" action → `rovo:agent` answers "why" with cited sources — agent + actions wired; live Rovo check pending deploy
- [x] Seed button creates demo context in <90s — verified live: page + ENGS-30/ENGS-31 created, idempotent re-run
- [x] Empty/permission states designed — error/empty SectionMessage states in panel + global page
- [x] **Dec 10: freeze.** Superseded — prod `v4.2.0` live on `one-atlas-wywx.atlassian.net` (`79/79` tests green, `forge lint` 0 issues, verified 2026-12-20)

## Tier 2 — v1 (Dec 11–19, freeze Dec 19; QA completed Dec 20)

Goal: the differentiating surfaces + submission-ready polish.

- [x] `rovo:skill` playbook for the decision-archaeologist investigation pattern (`decision-archaeology`)
- [x] Human-approved writes: `Approve & create review task` → live Jira task (`MOBL-69` created on camera in `v8`, rehearsal `MOBL-68`, earlier `MOBL-60`)
- [~] `rovo:mcp`: `get-decision-context` + `check-decision-conflict` declared in `manifest.yml`; external endpoint returned HTTP 404 prior to HITL org-admin opt-in toggle
- [x] Contradiction detection heuristics v1 (deterministic accepted/rejected ADR section terms, links, labels; `79/79` unit tests green)
- [x] Gallery QA: all 5 curated 3:2 (`1500×1000`) PNGs verified unclipped in `assets/gallery/` (`02`, `03`, `04` rebuilt 2026-12-20)
- [x] Demo recording: **`demo/video/decisionguard-demo-v8.mp4`** (`35.3s`, `1920×1080`, H.264, silent, `1.16 MiB`, crisp logo endcard, zero `DEV` badge) + `demo/PITCH-OUTLINE.md` + `demo/EVAL.md`
- [x] Devpost copy reconciled in `docs/SUBMISSION.md` (leads with verified **Best Agents**, alt **Best Teamwork Graph integration**)
- [ ] **[HITL]** Narration + mux + public YouTube upload, Developer Console share link, optional admin MCP opt-in, Devpost submit

## Tier 3 — Future (post-hackathon, do not build)

- Marketplace listing + review (the bonus path, needs 10–15+ business days)
- `rovo:agentConnector` (A2A) if external agents matter
- Bitbucket module → real code-edge linkage (which files/PRs an ADR governs)
- ComplianceChain pivot material (separation-of-duties, stale-SOP gates) if judges' vertical demands it
- Multi-decision graph view (Ripple-style impact propagation) as v2 surface
- Team/Business variant: DealBlocker precedent radar on JSM

## Demo video spec (≤3:00, see DEMO.md for full script)

| Segment | Length | Content |
|---|---|---|
| Hook / sell | ~0:15 | The problem in one breath: "your team changed a decision; three Jira tickets still assume the old one" |
| Key features | ~0:15–1:30 | Live app: issue panel flags contradiction → agent explains with citations → MCP gate stops Cursor |
| Explanation | ~1:30–2:30 | Why TWG + Rovo + MCP, evidence model, permission-awareness |
| Declarations | ~2:30–3:00 | Category, bonuses targeted, "Runs on Atlassian", install CTA |

## Agent onboarding (how to work on this repo)

1. Read `AGENTS.md` (root) first — it is the index and the rules.
2. `docs/CONSTRAINTS.md` overrides everything; `docs/ROADMAP.md` is the schedule.
3. `docs/REQUIREMENTS.md` = verified hackathon rules; `docs/DECISION.md` = why this product.
4. Platform facts marked `VERIFY` in docs are unconfirmed — confirm against current Atlassian docs before building on them.
5. No code before Tier 0 environment exists. Docs and research are always fair game.

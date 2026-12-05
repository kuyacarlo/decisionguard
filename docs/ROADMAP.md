# ROADMAP — DecisionGuard

Tiered plan. Constraints and kill criteria live in `CONSTRAINTS.md` — this file is the what/when, that file is the rules.

## Product thesis (one paragraph)

Software teams keep breaking or re-arguing old choices because decisions live in Confluence ADRs while work happens in Jira, and nothing checks new work against standing decisions. DecisionGuard puts a Decision Ledger on every Jira issue (what decisions it touches, who owns them, where it contradicts), a Rovo agent that answers "why was this decided?" with citations, and an MCP drift gate so coding agents (Cursor, Claude) check org constraints before writing code.

## Tier 0 — Foundation (Dec 6–9)

Goal: environment proven, TWG answer known, scaffold standing. **No product features.**

- [ ] Forge CLI installed, `forge login` done (HITL)
- [ ] Trial Cloud site with Rovo provisioned (HITL)
- [ ] Forge app scaffolded: manifest with Jira issue panel + Confluence context + `rovo:agent`/`rovo:action`/`rovo:skill`/`rovo:mcp` modules declared
- [ ] TWG spike: named `company_operation` queries for ADR↔issue edges; scope list confirmed; rate-limit behavior noted
- [ ] REST fallback path proven: Jira issue → linked Confluence pages via standard REST
- [ ] **Dec 8 EOD kill checkpoint** (see CONSTRAINTS.md)
- [ ] "Seed Demo Context" script designed (creates ADR + conflicting epic + linked issues)

## Tier 1 — MVP (Dec 10 freeze)

Goal: the smallest loop that demos the thesis end-to-end on a fresh site.

- [ ] Issue-panel Decision Ledger: list of related ADRs/decision pages + owner + contradiction flag (TWG-first, REST fallback)
- [ ] "Ask the agent" action → `rovo:agent` answers "why" with cited sources
- [ ] Seed button creates demo context in <90s
- [ ] Empty/permission states designed
- [ ] **Dec 10: freeze.** Anything not here moves to Tier 2 or dies.

## Tier 2 — v1 (Dec 11–19, freeze Dec 19)

Goal: the differentiating surfaces + submission-ready polish.

- [ ] `rovo:skill` playbook for the decision-archaeologist investigation pattern
- [ ] Human-approved writes: create review task / draft ADR amendment (approve click → Forge function → Jira/Confluence write)
- [ ] `rovo:mcp`: `get_decision_context` + `check_decision_conflict` exposed; verified callable from an external MCP client
- [ ] Contradiction detection heuristics v1 (label/keyword/status rules — deterministic first, LLM summary second)
- [ ] Fresh-site install test by a clean account; permission tests
- [ ] Demo recording (automated pipeline — see `DEMO.md`)
- [ ] Devpost copy: description, category, bonus selections, install instructions
- [ ] **Dec 15: first Devpost submission** (checkpoint)
- [ ] **Dec 19: hard freeze**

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

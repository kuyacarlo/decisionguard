# SUBMISSION — DecisionGuard (Devpost paste-ready)

Status: SUBMISSION-READY (pending HITL: install link, narration + YouTube upload, Devpost submit) — updated 2026-12-20 against live prod `v4.2.0` (`one-atlas-wywx.atlassian.net`).
Devpost constraints: English, public YouTube video <5min (ours 35.3s silent cut ready for narration), install link + judge instructions, category + bonus selections + write-ups.

---

## General info

### Project name

DecisionGuard

### Elevator pitch

> Your team already decided — the agents didn't get the memo. DecisionGuard enforces written decisions on Jira tickets and coding agents.

(135 chars. Alternates if needed: "A guardrail for your team's decisions — written in Confluence, enforced on every Jira ticket, checked by every coding agent before it writes code." / "Teams write decisions down, then AI agents rebuild the rejected ones. DecisionGuard flags the contradiction — and stops the agent before it codes.")

---

## Project Story — About the project

Paste everything below into the "About the project" editor:

```markdown
## Inspiration

Every engineering org writes down important decisions — ADRs in Confluence — and then watches the next sprint quietly contradict them. The pain isn't that decisions are unwritten; it's that they're written *where the work doesn't happen*. When AI coding agents entered the loop, the cost of that gap exploded: an agent reads the ticket, never the ADR, and confidently rebuilds the thing the team already rejected. We wanted a guardrail for decisions, not another dashboard.

## What it does

DecisionGuard puts a **Decision Ledger** on every Jira issue: the standing decisions (Confluence ADRs) it touches, who owns them, and where it contradicts — each flag cited to its source. A Rovo agent answers "why was
this decided?" across the issue↔page↔people graph, and the same checks are exposed over `rovo:mcp` so coding agents (Cursor, Claude) verify org constraints *before writing code*. Every finding cites a source; every write requires human approval.

## How we built it

A single Forge app (UI Kit 2 + Functions). Context retrieval is Jira/Confluence REST-first with Teamwork Graph enrichment layered on top, so it works even on sparse sites. Contradiction detection is deterministic-first (accepted vs. rejected ADR section terms, links, labels) with the Rovo agent layering cited explanations on top — the agent proposes, the org's written decisions dispose. Built solo with AI agents in ~2 weeks.

## Challenges we ran into

- **Teamwork Graph preview quirks** — per-object scopes, silent empty results on missing permissions, rate limits. Solved with a dual-path resolver and a scope-health indicator.
- **Keeping the agent honest** — the core risk was fabricated rationale. Every claim must carry a `SourceRef`; writes go through an explicit human-approve action; authz decisions use `accountId`, never LLM output.
- **Empty judge sites** — a fresh site has no ADRs and no edges. A one-click "Seed Demo Context" creates 1 ADR page and 2 Jira issues (one aligned, one contradicting) so the full workflow demos in under 90 seconds.

## Accomplishments that we're proud of

- One Forge app spanning Jira issue panels, Confluence ADR context, Teamwork Graph enrichment, and all four Rovo modules (`agent`, `action`, `skill`, `mcp`).
- A genuinely permission-aware demo — restricted users see filtered results, not errors.
- The MCP drift gate: the same org-constraint check packaged for a coding agent's loop outside Atlassian.

## What we learned

Organizational context is the moat — the app is a lens over data that already exists, not a new knowledge base. And "the agent proposes, the org's written decisions dispose" is a design pattern worth reusing anywhere AI touches consequential work.

## What's next for DecisionGuard

- Marketplace listing for the compliance-audit trail.
- Bitbucket module to link decisions to the actual files/PRs they govern.
- Ripple-style forward impact analysis: "this decision changed — find the
  work that would break."
- Team/Business variants: precedent radar for stalled approvals, handoff
  packets for ownership transfers.
```

---

## Built with (≤25 tags — pick ~12)

`Atlassian Forge` · `Jira` · `Confluence` · `Rovo` · `Teamwork Graph` · `Model Context Protocol` · `UI Kit` · `Node.js` · `JavaScript` · `GraphQL` · `AI Agents` · `Hackathon`

---

## Try it out

- Install link:

  [![Install now](https://img.shields.io/badge/Install%20now-Jira%20%2B%20Confluence-0052CC?style=for-the-badge&logo=atlassian&logoColor=white)](https://is.gd/m0UbSn)
- Repo: https://github.com/kuyacarlo/decisionguard
- Live demo site: https://one-atlas-wywx.atlassian.net

---

## Project Media (≤15 images, JPG/PNG/GIF, 3:2, ≤5MB)

All 5 curated 3:2 (`1500×1000`) gallery assets verified unclipped and `DEV`-badge-free in `assets/gallery/`:

1. `01-cover.png` — Branded DecisionGuard cover card
2. `02-panel-flagged.png` — `MOBL-59` full issue + Decision Ledger flagging contradiction vs `ADR-001` (`via Teamwork Graph`)
3. `03-panel-clean.png` — Clean/aligned `MOBL-58` green `Supports` verdict with source links (`via Teamwork Graph`)
4. `04-rovo-agent.png` — `MOBL-59` (`Review task created: MOBL-69`) + live `Decision Archaeologist` Rovo Chat answer with citations
5. `05-architecture.png` — Architecture diagram (UI Kit 2 + `asUser()` + TWG/REST + Rovo + MCP)

## Demo video URL

- Local verified silent cut: `demo/video/decisionguard-demo-v8.mp4` (`1920×1080`, H.264 `yuv420p`, `30fps`, **35.3s**, `1.16 MiB`, gitignored per G5; narration cues in `demo/PITCH-OUTLINE.md`).
- YouTube **public** only — [HITL: record narration, mux, upload public YouTube URL].

---

## Additional info (judges/organizers only)

### Submitter Type

Individual (solo entry)

### Submitter Country of Residence

Philippines

### Province (only if residing in Canada)

N/A

### Organization Name

N/A

### What date did you start this project?

2026-12-06

### Is your project new, or did it exist before October 27, 2026?

New. All code, docs, and design were created during the submission period.

### Installation link for judges

[HITL — generate via Developer Console "Start sharing your app"]

### Testing instructions / credentials for judges

> 1. Install DecisionGuard from the install link on any Jira/Confluence Cloud site (org admin consent required for Teamwork Graph scopes).
> 2. Open **Apps → DecisionGuard** (Jira Global Page) and click **Seed Demo Context** — creates 1 Confluence ADR page (`ADR-001: Reject stateless tokens for auditability`) and 2 Jira issues (one aligned, one contradicting) in under 90 seconds.
> 3. Click the contradicting issue link — the **Decision Ledger** panel flags the ADR contradiction in red with source citations.
> 4. Click **Approve & create review task** to create a real Jira review task, or click **Ask the agent** to open **Decision Archaeologist** in Rovo Chat.
> 5. *(Optional MCP — requires org-admin opt-in)* `rovo:mcp` (`decisionguard-mcp`) declares `check-decision-conflict` and `get-decision-context` in `manifest.yml`. After an org admin enables external MCP access in Connected Apps, connect Cursor/Claude to the app's MCP endpoint (`https://mcp.atlassian.com/forge/v1/cc0353fc-a604-4453-a7bd-2cad46c6f237`). *(Note: unconfigured sites return HTTP 404 before admin opt-in.)*
> No credentials needed beyond the judge's own Atlassian account; all reads run `asUser`.

### App ID (Developer Console)

`ari:cloud:ecosystem::app/cc0353fc-a604-4453-a7bd-2cad46c6f237`

### How the project meets the technology requirement

> DecisionGuard is a Forge app (`forge` CLI, manifest v2) integrating **Jira** (issue panel module), **Confluence** (ADR retrieval via REST), **Teamwork Graph** (curated GraphQL queries for decision↔work↔people edges), and **Rovo** (`rovo:agent`, `rovo:action`, `rovo:skill`, `rovo:mcp` modules). All reads run as the installing user (`asUser`); all writes require explicit human approval.

### Category

Apps for Software Teams

### Why this track

Decisions, ADRs, and coding-agent constraints are the daily reality of product-engineering orgs; Jira + Confluence is their canonical stack.

### Which Bonus Prize

**Best Agents** (primary verified bonus claim) — live Rovo `Decision Archaeologist` (`rovo:agent` + `rovo:skill` + 4 `rovo:action` tools) verified answering `MOBL-59` conflicts in Rovo Chat with cited `ADR-001` provenance, last-updated date, rejected-term rationale, and human-approved write guardrail (`Approve & create review task` → `MOBL-69`).

Alternative bonus: **Best Teamwork Graph integration** (`via Teamwork Graph` live enrichment across `MOBL-59` and `MOBL-58`). *(Note: `rovo:mcp` is declared in `manifest.yml`, but the external MCP endpoint returned HTTP 404 prior to HITL org-admin opt-in toggle — do **not** lead with Best MCP unless verified post-toggle.)*

### Marketplace bonus URL

Not submitted — Marketplace review timelines (10–15+ business days) exceed the hackathon runway.

### Forge experience

> Forge's manifest-driven model made the app genuinely serverless — UI Kit resolvers, Functions, and storage with no backend to run. What worked well: the `rovo:*` modules gave us agent, action, skill, and MCP surfaces from one codebase, and `asUser()` made permission-awareness nearly free. What we struggled with: Teamwork Graph preview quirks (per-object scopes, silent empty results, rate limits) and Rovo's practical payload limits vs. documented ones — both required defensive dual-path design. What we'd improve: clearer preview-feature changelogs and a local emulator for TWG queries.

### AI tools leveraged

> Devin (CLI agent) for implementation, research synthesis, and documentation; Claude/ChatGPT for strategy research and prompt iteration; Playwright for automated demo capture. AI agents wrote the majority of code under human review — which is also what the product itself is about: the agent proposes, verified context disposes.

### How much did this hackathon help you develop new skills or knowledge?

> Serverless app development on Forge, GraphQL API consumption under preview constraints, agentic system design (tool contracts, human-in-the-loop writes), and shipping a demo-ready product solo in under three weeks.

### How likely are you to use Forge/Atlassian again?

> Very likely — at work and personally. The Rovo + Teamwork Graph combination is the first platform surface where organizational context is a first-class API rather than scraped together.

### Eligibility confirmations

- [ ] I am at least the age of majority where I reside — confirm
- [ ] I am from an eligible jurisdiction — Philippines, verify not on excluded list
- [ ] I am not an employee/representative/agent of the Promotion Entities — confirm

---

## Open items before submission

- [ ] [HITL] Real install link (Developer Console → "Start sharing your app")
- [x] Repo public URL (`https://github.com/kuyacarlo/decisionguard`) — sync monorepo updates before submit
- [x] Curated 3:2 gallery PNGs (5/5 verified unclipped, zero `DEV` badge in `assets/gallery/`)
- [ ] [HITL] User voice narration + mux onto `demo/video/decisionguard-demo-v8.mp4` + YouTube public URL
- [x] Project start date (`2026-12-06`)
- [x] App ID confirmed (`ari:cloud:ecosystem::app/cc0353fc-a604-4453-a7bd-2cad46c6f237`, prod `v4.2.0` live)
- [ ] [HITL] Optional org-admin Connected Apps toggle for external `rovo:mcp` (currently HTTP 404)
- [ ] [HITL] Eligibility jurisdiction verified on Devpost rules page & final submit

# SUBMISSION — Devpost copy draft (DecisionGuard)

Status: DRAFT v0 — refine after MVP exists (Dec 10+) and again before Dec 15 first submission.
Devpost constraints: English, public YouTube video <5min (ours ≤3:00), install link + judge instructions, category + bonus selections + write-ups, explanation of how it meets the tech requirement.

---

## Project name

**DecisionGuard, Enforcing team decisions where work happens.**

## Elevator pitch / tagline (LOCKED, 135 chars)

> Your team already decided — the agents didn't get the memo. DecisionGuard enforces written decisions on Jira tickets and coding agents.

(alternates if needed: "A guardrail for your team's decisions — written in Confluence, enforced on every Jira ticket, checked by every coding agent before it writes code." / "Teams write decisions down, then AI agents rebuild the rejected ones. DecisionGuard flags the contradiction — and stops the agent before it codes.")

## Elevator description (Devpost "about" section, ~100 words)

> Teams write down important decisions — ADRs in Confluence — then keep shipping Jira tickets and AI-generated code that contradict them. DecisionGuard puts a **Decision Ledger** on every Jira issue: it traverses Atlassian's Teamwork Graph to surface the standing decisions an issue touches, flags contradictions with cited evidence, and lets a Rovo agent explain *why* a decision was made. The same checks are exposed over `rovo:mcp`, so coding agents like Cursor and Claude can verify organizational constraints **before writing a line of code**. Every finding cites its source; every write requires human approval.

## Problem section

- Decisions decay: ADRs go stale, people leave, tickets contradict standing choices — and nobody notices until after merge.
- AI coding agents accelerate the damage: they see the ticket, not the org's decision history.
- Existing tools show *what* changed, not *why* — and none check constraints at code-generation time.
- Root cause: decisions live as static documents detached from the active work graph.

## Solution section

Three surfaces, one Forge app:

1. **Issue-panel Decision Ledger** (Jira) — related ADRs, decision owners, contradiction flags with source citations. Teamwork Graph first, Jira/Confluence REST fallback so it works even on sparse sites.
2. **Rovo decision-archaeologist** (`rovo:agent` + `rovo:skill` + `rovo:action`) — answers "why was this decided?" across issues, pages, and people; drafts ADR amendments and review tasks for human approval. Never invents history — every claim carries a `SourceRef`.
3. **Coding-agent drift gate** (`rovo:mcp`) — `get_decision_context` and `check_decision_conflict` tools let Cursor/Claude/Desktop agents check org constraints before generating code.

## How it meets the tech requirement

> DecisionGuard is a Forge app (`forge` CLI, manifest v2) integrating **Jira** (issue panel module), **Confluence** (ADR retrieval via REST), **Teamwork Graph** (curated GraphQL queries for decision↔work↔people edges), and **Rovo** (`rovo:agent`, `rovo:action`, `rovo:skill`, `rovo:mcp` modules). All reads run as the installing user (`asUser`); all writes require explicit human approval.

## Category + bonus selections

- **Category:** Apps for Software Teams
- **Bonus selections:** Best Agents (rovo:agent/skill/action) · Best app with Atlassian MCP (rovo:mcp) · Best Teamwork Graph integration
- (Marketplace: not selected — review timeline exceeds runway)

## Install instructions (judge-facing, draft)

> 1. Install DecisionGuard from [install link] on any Jira/Confluence Cloud site (org admin consent required for Teamwork Graph scopes).
> 2. Open any Jira issue → **Decision Ledger** panel appears in the right sidebar.
> 3. Click **Seed Demo Context** — creates a sample ADR, an epic, and two issues (one aligned, one contradicting) in under 90 seconds.
> 4. Open the contradicting issue → the panel flags the ADR conflict in red with citations.
> 5. Click **Ask the agent** → the Rovo agent explains the decision and drafts a review task; approve to create it.
> 6. (MCP) In Cursor/Claude: add the app's MCP endpoint (`https://mcp.atlassian.com/forge/v1/{appId}`), enable "Expose tools via external MCP" in Connected Apps, then call `check_decision_conflict`.

## Demo video outline (maps to DEMO.md)

0:00–0:15 hook → 0:15–1:30 live app (panel flag → agent → approve → MCP call) → 1:30–2:30 why it works → 2:30–3:00 declarations + install CTA.

## Devpost form fields — fill-in guide

### Project Story (Devpost fixed sections — draft, fill real details post-build)

```markdown
## Inspiration

Every engineering org writes down important decisions — ADRs in Confluence —
and then watches the next sprint quietly contradict them. The pain isn't that
decisions are unwritten; it's that they're written *where the work doesn't
happen*. When AI coding agents entered the loop, the cost of that gap exploded:
an agent reads the ticket, never the ADR, and confidently rebuilds the thing
the team already rejected. We wanted a guardrail for decisions, not another
dashboard.

## What it does

DecisionGuard puts a **Decision Ledger** on every Jira issue: the standing
decisions (Confluence ADRs) it touches, who owns them, and where it
contradicts — each flag cited to its source. A Rovo agent answers "why was
this decided?" across the issue↔page↔people graph, and the same checks are
exposed over `rovo:mcp` so coding agents (Cursor, Claude) verify org
constraints *before writing code*. Every finding cites a source; every write
requires human approval.

## How we built it

A single Forge app (UI Kit 2 + Functions + Storage). Context retrieval is
Teamwork Graph-first with a Jira/Confluence REST fallback, so it works even
on sparse sites. Contradiction detection is deterministic-first (labels,
links, statuses) with the Rovo agent layering cited explanations on top —
the agent proposes, the org's written decisions dispose. Built solo with AI
agents in ~2 weeks.

## Challenges we ran into

- **Teamwork Graph preview quirks** — per-object scopes, silent empty
  results on missing permissions, rate limits. Solved with a dual-path
  resolver and a scope-health indicator.
- **Keeping the agent honest** — the core risk was fabricated rationale.
  Every claim must carry a `SourceRef`; writes go through an explicit
  human-approve action; authz decisions use `accountId`, never LLM output.
- **Empty judge sites** — a fresh site has no ADRs and no edges. A one-click
  "Seed Demo Context" creates the ADR, epic, and conflicting issues so the
  full workflow demos in under 90 seconds.

## Accomplishments that we're proud of

- One Forge app covering four bonus surfaces: Jira panel, Confluence context,
  Teamwork Graph traversal, and all four Rovo modules (`agent`, `action`,
  `skill`, `mcp`).
- A genuinely permission-aware demo — restricted users see filtered results,
  not errors.
- The MCP drift gate: the same org-constraint check available inside a
  coding agent's loop, outside Atlassian entirely.

## What we learned

Organizational context is the moat — the app is a lens over data that already
exists, not a new knowledge base. And "the agent proposes, the org's written
decisions dispose" is a design pattern worth reusing anywhere AI touches
consequential work.

## What's next for DecisionGuard

- Marketplace listing for the compliance-audit trail.
- Bitbucket module to link decisions to the actual files/PRs they govern.
- Ripple-style forward impact analysis: "this decision changed — find the
  work that would break."
- Team/Business variants: precedent radar for stalled approvals, handoff
  packets for ownership transfers.
```

### Built with (≤25 tags — pick ~12)

`Atlassian Forge` · `Jira` · `Confluence` · `Rovo` · `Teamwork Graph` · `Model Context Protocol` · `UI Kit` · `Node.js` · `TypeScript` · `GraphQL` · `AI Agents` · `Hackathon`

### Try it out links

- Install link: [TBD — post `forge deploy`/`forge install`]
- Repo: [TBD — GitHub URL]
- Live demo site: [TBD — provisioned site URL]

### Project Media (≤15 imgs, JPG/PNG/GIF, 3:2, ≤5MB)

Shot list (capture during demo recording):
1. Hero: Decision Ledger panel on contradicting issue (flagged ADR in red)
2. Panel clean state (aligned issue)
3. Rovo agent "why" answer with citations
4. Approve → review task created
5. MCP `check_decision_conflict` terminal/output
6. Seed Demo Context button/result
7. Architecture diagram PNG
8. Empty / permission-denied state

### Demo video URL

- YouTube **public** only. First 5 min reviewed; ours ≤3:00.
- Pipeline: `/docs/DEMO-PIPELINE.md` (repo root).

## Final page fields (Devpost last page)

### Prior work declaration

> Built entirely during the CodeGeist 2026 submission period. No prior code/repos/products used; research docs informed design only.

### Install link + App ID

- Install link: [TBD — post `forge deploy` + share flow]
- App ID (Developer Console): [TBD]
- Instructions: see "Install instructions" section above (same content, paste into the judges' instructions field).

### Tech requirement explanation

> Forge app integrating **Jira** (issue panel), **Confluence** (ADR retrieval via REST), **Teamwork Graph** (curated GraphQL queries for decision↔work↔people edges), and **Rovo** (`rovo:agent`, `rovo:action`, `rovo:skill`, `rovo:mcp` modules).

### Category + track rationale

- **Category:** Apps for Software Teams
- **Why:** decisions, ADRs, and coding-agent constraints are the daily reality of product-engineering orgs; Jira + Confluence is their canonical stack.

### Marketplace bonus

> Not submitted — Marketplace review timelines (10–15+ business days) exceed the hackathon runway.

### Forge experience

> Forge's manifest-driven model made the app genuinely serverless — UI Kit resolvers, Functions, and storage with no backend to run. What worked well: the `rovo:*` modules gave us agent, action, skill, and MCP surfaces from one codebase, and `asUser()` made permission-awareness nearly free. What we struggled with: Teamwork Graph preview quirks (per-object scopes, silent empty results, rate limits) and Rovo's practical payload limits vs. documented ones — both required defensive dual-path design. What we'd improve: clearer preview-feature changelogs and a local emulator for TWG queries.

### AI tools leveraged

> Devin (CLI agent) for implementation, research synthesis, and documentation; Claude/ChatGPT for strategy research and prompt iteration; Playwright for automated demo capture. AI agents wrote the majority of code under human review — which is also what the product itself is about: the agent proposes, verified context disposes.

### Skills developed

> Serverless app development on Forge, GraphQL API consumption under preview constraints, agentic system design (tool contracts, human-in-the-loop writes), and shipping a demo-ready product solo in under three weeks.

### Likelihood to use Forge/Atlassian again

> Very likely — at work and personally. The Rovo + Teamwork Graph combination is the first platform surface where organizational context is a first-class API rather than scraped together.

### Eligibility

- Age of majority: ✅ (confirm)
- Eligible jurisdiction: ✅ Philippines — not on excluded list (confirm)
- Not an employee/agent of Promotion Entities: ✅ (confirm)

## Open items before submission

- [ ] Real install link (post `forge deploy` + `forge install`)
- [ ] App name/key finalized in manifest
- [ ] Screenshots/GIF for Devpost gallery (capture during demo recording)
- [ ] YouTube public URL
- [ ] Written confirmation of which bonus boxes to check on the form
- [ ] Prune any claim that depends on a Tier-2 feature that got cut (kill criteria apply)

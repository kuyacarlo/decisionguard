# PRD — DecisionGuard

Status: v0 draft for agent consumption. Constraints: `CONSTRAINTS.md`. Schedule: `ROADMAP.md`.

## Problem

Software teams keep shipping work that contradicts decisions they already made, because decisions live as Confluence pages while execution lives in Jira, and nothing connects them at the moment of work. AI coding agents make it worse: they write code from the ticket alone, never seeing the ADR that forbids the approach.

One sentence (5-year-old test): *The team decided something important last month, wrote it down, and forgot — now the robot is rebuilding the thing they already said no to.*

## ICP

**For:** engineering orgs ~15–200 devs running Jira + Confluence, with architectural decisions in ADRs and coding agents (Cursor, Claude, Copilot) in the loop.

**Not for:** solo devs, non-Jira orgs, teams without written decisions, managers who want velocity dashboards, compliance-only buyers (that's ComplianceChain territory).

## Measures of success (demo-able, judge-checkable)

1. Judge installs on fresh site, clicks "Seed Demo Context", sees a contradiction flagged on a Jira issue in <90s.
2. Every flag/claim in the panel cites a source object (issue key, page title, accountId) — zero uncited assertions.
3. Rovo agent answers "why was X decided?" using only retrieved context; refuses/invents nothing when sources are absent.
4. `check_decision_conflict` MCP tool returns a structured verdict an external agent can act on.
5. All reads permission-filtered via `asUser()`; a restricted user sees only what they could see natively.

## Scope

### In (the 3 features)

1. **Issue-panel Decision Ledger** — Jira issue panel module. Shows: related decision pages (ADRs), decision owner, status signals, contradiction flag. Data path: TWG traversal first → Jira/Confluence REST fallback.
2. **Rovo decision-archaeologist** — `rovo:agent` + `rovo:action` + `rovo:skill`. Answers provenance questions, walks issue↔page↔people edges, drafts (never auto-writes) an ADR amendment or review task. Human approves.
3. **Coding-agent drift gate** — `rovo:mcp` exposes `get_decision_context(issueRef)` and `check_decision_conflict(issueRef, proposedChange)` so Cursor/Claude check constraints pre-code.

### Out (explicit)

- No codebase/repo access, no Bitbucket module
- No standalone knowledge base or decision store
- No autonomous writes of any kind
- No Slack/Teams ingestion, no meeting summaries
- No dashboards, velocity metrics, or reporting
- No `rovo:agentConnector`, no Forge LLM APIs
- Marketplace listing (post-hackathon)

## User stories

- As a **tech lead**, I want the Jira issue I'm viewing to show which ADRs it touches and whether it contradicts one, so I catch drift before merge.
- As a **developer**, I want to ask "why did we decide X?" and get an answer with citations, so I don't dig through Confluence for 20 minutes.
- As an **engineering manager**, I want the agent to draft a review task when it finds a contradiction, so policy becomes action without me writing it.
- As a **coding-agent user**, I want my IDE agent to check org constraints before writing code, so it doesn't rebuild rejected approaches.
- As a **judge**, I want a one-click seed that makes the whole workflow visible on an empty site.

## User journey (demo path)

1. Judge installs app → clicks **Seed Demo Context** → app creates: one Confluence ADR ("no stateless tokens — auditability"), one epic, two linked issues (one compliant, one contradicting).
2. Judge opens the contradicting issue → **Decision Ledger panel** highlights the ADR in red with reason.
3. Judge clicks **Ask the agent** → Rovo agent explains the decision, cites the ADR author/date, proposes an ADR amendment draft.
4. Judge approves → review task created in Jira (human-confirmed write).
5. (Bonus beat) Judge opens MCP client / Cursor → calls `check_decision_conflict` → gets the same verdict programmatically.

## Data shapes (contracts for agents — refine during Tier 0)

```
DecisionRef    { id, kind: 'adr'|'decision-page'|'issue', ref: issueKey|pageId, title, ownerAccountId, updatedAt, url }
LedgerEntry    { decision: DecisionRef, relation: 'supports'|'touches'|'contradicts', evidence: SourceRef[], confidence }
ConflictVerdict{ decision: DecisionRef, conflict: bool, rationale: string, sources: SourceRef[], suggestedAction }
SourceRef      { type: 'jira-issue'|'confluence-page'|'twg-edge', id, title, url, excerpt? }
```

Rules: every `LedgerEntry`/`ConflictVerdict` must carry ≥1 `SourceRef`. `confidence` is informational only — deterministic flags outrank LLM summaries. All shapes are Forge-Storage-serializable JSON; no external DB.

## Open questions (resolve in Tier 0, not before)

- VERIFY: exact TWG curated query names + required `read:graph:*` scopes for ADR↔issue edges (docs may have moved since research).
- VERIFY: `rovo:mcp` manifest syntax and external-access enablement flow on current CLI.
- VERIFY: whether Confluence page panels/modules are needed or Jira panel alone carries the demo.
- Does contradiction detection v1 use labels/keywords only, or one cheap LLM pass? (Default: deterministic first.)

# DecisionGuard

> Your team already decided — the agents didn't get the memo. DecisionGuard enforces written decisions on Jira tickets and coding agents.

CodeGeist 2026 submission · Category: **Apps for Software Teams** · App ID: `ari:cloud:ecosystem::app/cc0353fc-a604-4453-a7bd-2cad46c6f237`

## Problem

Engineering teams document architectural decisions (ADRs) in Confluence, then execute work in Jira. AI coding agents read the ticket, miss the ADR, and rebuild rejected approaches.

## Features

1. **Issue-panel Decision Ledger (`jira:issuePanel`, UI Kit 2)** — Checks the current Jira issue against standing Confluence ADRs using deterministic term overlap against accepted and rejected sections, surfaces owners and citations, and layers Teamwork Graph enrichment when available (REST always works as the fallback).
2. **Rovo Decision Archaeologist (`rovo:agent` + `rovo:skill` + `action`)** — Answers "why was this decided?" with cited `SourceRef` links. Proposes review tasks as drafts only; writes occur solely after explicit human approval in the panel.
3. **Coding-agent drift gate (`rovo:mcp`)** — Exposes `get-decision-context` and `check-decision-conflict` so external agents (Cursor, Claude) can verify org constraints before writing code.

## Architecture

- **Forge UI Kit 2 (`render: native`)** — `jira:globalPage` (`decisionguard-home`) + `jira:issuePanel` (`decision-ledger`)
- **Permission-filtered reads (`api.asUser()`)** — Zero `asApp()` calls; restricted users see filtered results rather than errors
- **Data path** — Jira/Confluence REST-first + Teamwork Graph enrichment (`confluencePageOwners`, `confluencePageContributors`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemGoals`)
- **Human-in-the-loop writes** — `propose-review-task` returns a draft only; `approveReviewTask` creates a Jira task only after clicking **Approve & create review task**
- **Runtime** — Node.js 24 (`nodejs24.x`, `arm64`, 256MB), zero Forge Storage usage, zero Forge LLM calls

## Quickstart for judges (<90s)

1. Install DecisionGuard on a Jira + Confluence Cloud site.
2. Open **Apps → DecisionGuard** (Jira Global Page) and click **Seed Demo Context**.
   - Idempotently creates **1 Confluence ADR page** (`ADR-001: Reject stateless tokens for auditability`) and **2 Jira issues** (one aligned, one contradicting) in a Jira Software project.
3. Open the contradicting issue link — the **Decision Ledger** panel flags the contradiction with source citations.
4. Click **Approve & create review task** to turn the finding into a real Jira task, or click **Ask the agent** to open the **Decision Archaeologist** in Rovo Chat.
5. *(Optional MCP)* Add `https://mcp.atlassian.com/forge/v1/cc0353fc-a604-4453-a7bd-2cad46c6f237` in an MCP client after enabling external MCP access in Connected Apps, then invoke `check-decision-conflict` or `get-decision-context`.

## Local development

```bash
pnpm install
pnpm test        # 79 unit & pipeline tests (node --test)
forge lint
```

## License

MIT

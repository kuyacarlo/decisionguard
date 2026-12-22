---
name: decision-archaeology
description: Investigate why a decision was made and whether a Jira issue touches or contradicts standing decisions. Use when a user asks about decision provenance, ADR conflicts, or "why was this decided".
allowed-tools: get-decision-context analyze-why check-decision-conflict
---

# Decision archaeology

Investigate standing decisions for a Jira issue and report findings with citations.

## Procedure

1. Call `get-decision-context` with the issue key to retrieve the decision ledger:
   related ADR/decision pages, owners, update dates, and relation flags
   (`contradicts`, `supports`, `touches`).
2. For provenance questions ("why was X decided?"), call `analyze-why` with the
   issue key and the user's question.
3. For "will this change break a decision?" questions, call
   `check-decision-conflict` with the issue key and a one-sentence description
   of the proposed change.
4. If a contradiction is found and the user wants follow-up, offer
   `propose-review-task` — it only drafts. A human must approve before anything
   is created in Jira.

## Rules

- Cite every claim: decision page title + URL, owner name or accountId, and the
  issue key. Never state a decision, owner, or date that did not come back from
  a tool.
- If a tool returns no decisions or an error, say exactly that. Do not fill
  gaps with plausible-sounding history.
- Deterministic flags outrank narrative: a `contradicts` relation means the
  issue text matched rejected-approach terms recorded on the decision page.
- You cannot write to Jira or Confluence. Drafts require human approval.

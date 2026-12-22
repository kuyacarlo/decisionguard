# ARCHITECTURE — DecisionGuard

Three data services, Jira + Confluence at the center, Teamwork Graph as traversal layer. All inside one Forge app. Constraints: `CONSTRAINTS.md`.

## Service map

```
                 ┌─────────────────────────────────────────┐
                 │            Forge App (one deployable)    │
                 │                                          │
  Jira issue ───►│  jira:issuePanel (UI Kit)                │
  panel          │    └─ resolver: getDecisionLedger        │
                 │         ├─ TWG query (company_operation) │──► Teamwork Graph API
                 │         └─ REST fallback ────────────────┼──► Jira REST / Confluence REST
                 │                                          │
  Confluence ───►│  (context only: ADR pages fetched via    │
                 page          Confluence REST; page panel   │
                 (optional)   is Tier-2 if demo needs it)   │
                 │                                          │
  Rovo chat ────►│  rovo:agent "Decision Archaeologist"     │
                 │    ├─ rovo:action get_decision_context   │
                 │    ├─ rovo:action analyze_why            │
                 │    ├─ rovo:action propose_review_task    │──► Jira write (on approve)
                 │    └─ rovo:skill SKILL.md playbook       │
                 │                                          │
  External AI ──►│  rovo:mcp                                 │
  (Cursor/Claude)│    ├─ get_decision_context               │
                 │    └─ check_decision_conflict            │
                 └─────────────────────────────────────────┘
```

Same Forge functions back the panel, the agent, and the MCP tools — no duplicate logic (research consensus, both AIs).

## Modules (manifest plan — VERIFY syntax against current Forge docs before scaffolding)

| Module | Purpose | Tier |
|---|---|---|
| `jira:issuePanel` | Decision Ledger UI in Jira issue view | MVP |
| `confluence:spacePage` or content-byline (optional) | ADR-side context if demo needs it | Tier 2 decision |
| `rovo:agent` | Decision Archaeologist agent + conversation starters | MVP |
| `rovo:action` | `get_decision_context`, `analyze_why`, `propose_review_task`, `check_decision_conflict` (verbs: GET for reads, CREATE for approved writes) | MVP/Tier 2 |
| `rovo:skill` | SKILL.md investigation playbook | Tier 2 |
| `rovo:mcp` | Expose read actions as MCP tools; ≤50 actions, external access needs org-admin opt-in | Tier 2 |
| Forge Storage | App state only: prefs, seeder flags, short-TTL context cache | MVP |
| Scheduled trigger (optional) | Re-check contradictions on issue update | Future |

## Data flow — the money path

1. Judge opens Jira issue → `jira:issuePanel` resolver fires `getDecisionLedger(issueKey)`.
2. Resolver queries TWG via `api.asUser().requestTeamworkGraph(...)` with named `company_operation` queries (VERIFY exact names). GraphQL errors are checked explicitly — HTTP 200 can still carry errors.
3. On empty/error/timeout → REST fallback: Jira issue links + Confluence REST search for ADR references.
4. Ledger entries normalized to `LedgerEntry` shape (see PRD). Deterministic relation hints (labels, status, explicit links) computed first; agent summary is layered on, never substituted.
5. "Ask the agent" → `rovo:agent` calls `analyze_why` action → returns cited answer. Write proposals return a draft + require confirm.
6. MCP path: external agent calls `check_decision_conflict(issueRef, proposedChange)` → same resolver core, returns `ConflictVerdict`.

## Scopes (verified 2026-12-06 — see FORGE-VERIFY.md)

- Jira: `read:jira-work`, `write:jira-work` (approved task creation only), `read:jira-user`
- Confluence: `read:confluence-content.all` (or narrower), `write:confluence-content` only if ADR amendment ships in v1
- TWG: **per-object-type** `read:graph:issue:jira`, `read:graph:page:confluence`, `read:graph:user:atlassian`, `read:graph:team:atlassian` — broad `read:graph:jira`/`confluence` are being retired; missing scope = silent empty results, so scope health must be surfaced in UI/debug
- `storage:app` for Forge Storage

## Key platform gotchas (verified — see FORGE-VERIFY.md for sources)

- TWG: Forge-only, Jira/Confluence installs, org-admin consent, Relay cursor pagination (`first`/`after`, default ~25), curated field-name queries only (no raw Cypher), ~128 calls/20s rate limit, missing scopes → silent empty results, per-object `read:graph:*` scopes.
- **TWG verified live 2026-12-07** (probe of `/gateway/api/graphql/twg` on the demo site — details in `BUILD-STATUS.md`):
  - `operationName` is REQUIRED, shaped `[company]_[operation]` (company ≥3 chars, operation ≥4) AND must equal the operation name inside the query document (`query decisionguard_pageowners(...)`) — mismatch → "Unknown operation".
  - `X-Query-Context` header required: `ari:cloud:jira::site/{cloudId}` (any product prefix accepted).
  - Entity ARIs embed cloudId in the product segment: `ari:cloud:confluence:{cloudId}:page/{pageId}`, `ari:cloud:jira:{cloudId}:issue/{issueId}`.
  - `AtlassianUser` fields: `accountId`, `name` (`displayName` does NOT exist). `ExternalPullRequest`: `id title url status`. `AtlassianGoal`: `name description`. `Goal` type does not exist.
  - Confirmed working queries: `confluencePageOwners`, `confluencePageContributors`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemGoals` (latter two return empty on unlinked issues — normal).
- `rovo:action` modules are declared as `action:` (not `rovo:action:`); verbs GET/CREATE/UPDATE/DELETE/TRIGGER; automation agents get GET only; 5 MB documented but ~1 MB practical in Rovo chat; 55s runtime cap.
- `rovo:mcp`: one per app, ≤50 tools, external endpoint `https://mcp.atlassian.com/forge/v1/{appId}`, admin opt-in toggle required.
- `rovo:skill`: Preview; declare via `skills:` on rovo:agent; reported scoping bug (exposes all app actions) UNRESOLVED — test explicitly, keep action list minimal.
- UI Kit 2 requires `render: native` in the issuePanel manifest.
- Forge CLI needs Node ≥22.23.4 (Node 18 discontinued); local v22.23.1 may need bump.
- Rovo absent on free `*-dev` sites — use `forge site provision` (90-day Rovo demo site).
- Never trust LLM output for authz; read `context.accountId` for identity.

## Seed Demo Context (P0, not polish)

One Forge function/button that creates, on the current site:
- 1 Confluence ADR page (decision: reject stateless tokens for auditability; owner: seeded persona)
- 1 epic + 2 issues: one aligned, one contradicting (links to the ADR)
- Idempotent: safe to run twice (check by label `decisionguard-demo`)

Purpose: judges on a fresh site must reach the full workflow in <90s. This is the demo.

## What agents must NOT do

- No code before Tier 0 env exists (see ROADMAP).
- No new npm deps without checking `package.json` conventions; prefer Forge/Atlassian SDK packages already in the scaffold.
- No `asApp` for user-facing reads.
- No writes without the approve-action pattern.
- No comments restating code; no speculative abstractions (see root `AGENTS.md`).

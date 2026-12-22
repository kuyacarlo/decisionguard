# BUILD-STATUS — DecisionGuard agent build log

Last updated: 2026-12-07 (agent session). Shared memory — orchestrator mirrors to monorepo.

## TL;DR

All three MVP features are code-complete and **verified against the live site**
through a faithful `@forge/api` stub (real Jira/Confluence/TWG calls via the
saved demo-site session). The ONLY blocker to deploy/install/panel-render is
missing Forge CLI credentials — `forge login` must be re-run by the human.

## Verified working (evidence)

Environment: node v22.23.4, pnpm 10.23.0, forge 16.0.0 under
`/home/kaoru/.local/share/pnpm` (PATH prefix required).

| Check | Command / method | Result |
|---|---|---|
| Manifest schema | ajv vs `@forge/manifest@13.9.1` manifest-schema.json | VALID except `app.rovo` (schema predates it; docs REQUIRE it for rovo:skill/mcp) |
| UI Kit bundles | esbuild bundle of both .jsx resources + src/index.js | clean, no errors |
| Unit tests | `pnpm test` (node --test) | **87/87 pass** (was 5): TWG/REST stubs + fake site in `test/helpers.mjs`; covers relation rules, contradiction regressions (bugs 1–3), seed idempotency, action verdicts, resolver approve-write, panel helpers |
| Seed on live site | real `seedDemoContext()` via stub → site REST | created Confluence page `3244036` (space ENGS) + issues `ENGS-30` (aligned), `ENGS-31` (contradicting); re-run → `reused:true`, no dupes |
| Ledger REST path | real `getDecisionLedger('ENGS-31')` | entry: ADR-001 relation=`contradicts`, confidence=high, owner=JC Santos, 2 SourceRefs |
| Ledger aligned issue | `getDecisionLedger('ENGS-30')` | relation=`supports` (after relation-rule fix — see below) |
| TWG live | real `twgProbe`/`enrichPage`/`enrichIssue` via stub→gateway | status `ok`, owner edges returned (JC Santos); **TWG kill checkpoint PASSED** |
| MCP verdict logic | real `checkDecisionConflict` | "use stateless JWT tokens" → `conflict:true`, matchedRejectedTerms `[stateless, tokens]`; "opaque server-side sessions" → `conflict:false` |
| Resolver invoke path | real `resolver.getDefinitions()` handler via stub | `getDecisionLedger` → contradicts+TWG ok; `seedDemoContext` → reused; `approveReviewTask` → **created real Jira issue ENGS-32** (write path proven) |

Seed data now lives on the site: ADR page `3244036`, issues `ENGS-30`/`ENGS-31`
(label `decisionguard-demo`). Panel will light up as soon as the app deploys.

## Bugs found & fixed this session

1. **`decisionTerms` section parser always returned empty rejected-terms** —
   the end-boundary regex matched the marker at slice position 0, yielding an
   empty slice. Contradiction detection could NEVER fire. Fixed by slicing
   after the marker and bounding on next section heading. (Caught by unit test.)
2. **False `contradicts` on compliant issues** — an issue quoting the ADR title
   ("…Reject stateless tokens…") matched rejected terms. New rule
   `relationFor()`: contradicts only when rejected-term hits OUTNUMBER
   accepted-term hits; section-heading stopwords added; term lists deduped.
3. **`checkDecisionConflict` ignored `proposedChange`** — verdict now scores
   the proposed text against each decision's rejected/accepted terms
   (`opts.proposedText` through `getDecisionLedger`); issue-level drift reported
   separately as `issueLevelConflicts`.
4. **TWG layer was non-functional** — rewritten after live probing (see
   ARCHITECTURE.md gotchas): operationName now required + injected, correct
   entity ARI format, `X-Query-Context` header, real field names
   (`name` not `displayName`; `AtlassianGoal`; PR `status` scalar).
5. **Seed fragility** — was hardcoded to first project (CLSD, a JSM project)
   and first space. Now scores projects (Task + dev-types + eng-name) and
   spaces, tries up to 4 project candidates, resumes partial seeds by summary
   match, reuses existing page.
6. **Missing Confluence write scope** — seed creates a page; added
   `write:confluence-content` + `read:confluence-space.summary` to manifest.
7. `gql()` now catches transport exceptions; TWG owners rendered in panel.

8. **Human-approve write loop had no UI** — panel now shows "Approve & create
   review task" on each contradiction; click → `approveReviewTask` resolver →
   Jira Task (verified: created ENGS-32). Resolver description now emits proper
   ADF paragraphs/hardBreaks.
9. **TWG owners not rendered** — panel shows `TWG owners` line when present.

## BLOCKER — human action required

**`forge login` credentials are gone.** `~/.local/share/Atlassian/Forge/` is
empty; `forge whoami`/`forge deploy`/`forge lint` all fail with "Not logged in"
(verified as both root and kaoru). ENVIRONMENT.md's "login DONE" is stale.

Human must run once (any shell as kaoru):
```
forge login -u <atlassian-email> -t <api-token> --non-interactive
```
(API token from id.atlassian.com → Security → API tokens.)

After re-login, agent can immediately: `forge deploy` → `forge install` on
one-atlas-wywx → verify panel/agent/MCP on the already-seeded ENGS-30/31.

Also still HITL (unchanged): Devpost account + submissions, YouTube uploads,
rovo:mcp external-access admin toggle when MCP path is exercised.

## Not yet verified (needs deploy)

- `jira:issuePanel` render on a real issue (JSX bundles clean; resolver proven
  via stub — remaining risk is view-context field names, mitigated by 3-way
  issueKey fallback).
- Rovo agent conversation + `rovo.open` from panel (bridge API confirmed in
  @forge/bridge 7.4.0 types).
- `rovo:mcp` external endpoint + admin toggle (Dec-13 checkpoint still ahead).
- Forge-as-user OAuth scopes on install (org-admin consent click).

## Git

Commits landed signed on `main` (`b88d301` code, `57fe3c9` docs; `%G?` = G).
NOTE for future agents: `git` IS at `/usr/bin/git` (earlier PATH check was
misleading); `git-profile` binary is broken (can't parse `~/.gitprofile`) —
identity set repo-locally to match history (John Carlo Santos / kuyacarlo
noreply / signingkey 4A987C0AE7A8B422). GPG secret key lives in kaoru's
keyring; commit **as kaoru** (`su kaoru -c`) — root's keyring is empty.
Public key was re-imported from github.com/kuyacarlo.gpg on Dec 7 after
pubring.kbx was found empty; secret key survived in private-keys-v1.d.
Not pushed (3 commits ahead of origin incl. prior scaffold commit).

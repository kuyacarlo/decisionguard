# CONSTRAINTS — DecisionGuard (project-specific)

Inherits all of `/docs/CONSTRAINTS.md` (shared root: scope/tech/time/kill-criteria/HITL rules apply here too). This file adds product identity and project-specific items.
Last updated: 2026-12-06.

## Product identity

- **Name:** DecisionGuard (working title; rename only if it costs nothing).
- **One-line:** Inside Jira, see which standing decisions an issue touches or contradicts; ask the Rovo agent why; get evidence; optionally create a review task / ADR amendment. Coding agents check the same constraints via `rovo:mcp` before writing code.
- **Category:** Apps for Software Teams.
- **Bonus targets (eligibility only, one pays):** Rovo Agents, Atlassian MCP, Teamwork Graph. Marketplace bonus is deprioritized (10–15+ business day review vs our runway).

## Scope constraints

1. **Max 3 features, MVP frozen Dec 10.** The trio only:
   - Issue-panel Decision Ledger (Jira issue panel: linked ADRs, owners, contradiction flags)
   - Rovo decision-archaeologist agent (`rovo:agent` + `rovo:skill` + `rovo:action`)
   - Coding-agent drift gate (`rovo:mcp`: `get_decision_context`, `check_decision_conflict`)
2. **No new system of record.** Forge Storage holds app state only (prefs, seeder flags, short-lived context cache). Decisions/ADRs live in Confluence/Jira. We are a lens, not a knowledge base.
3. **No codebase access.** No repo indexing, no Bitbucket module, no source parsing. The code link is exclusively the MCP gate + TWG linked-PR/deploy edges.
4. **LLM never writes without human confirm.** Rovo drafts; every write (task creation, ADR amendment) requires an explicit approve action. Deterministic checks (accountId, timestamps, labels) for anything authz/compliance-flavored — never LLM judgment.
5. **TWG is an accelerator, not a dependency.** Every graph-backed feature has a working Jira/Confluence REST path. If TWG returns nothing on the judge's site, the app still demos end-to-end minus the bonus claim.

## Technical constraints

6. **Forge UI Kit only.** No custom UI / React front-end unless UI Kit provably cannot render it (document the proof first).
7. **`api.asUser()` everywhere** for user-facing reads. Permission-filtered results are a feature we demo, not a bug we patch.
8. **Dev environment = trial/premium Cloud site with Rovo**, provisioned day 1. Never build against a free `*-dev` site.
9. **Forbidden modules/APIs:** `rovo:agentConnector` (55s cap, Jira-only, known bugs), Forge LLM APIs (not credited, no bonus). Do not relitigate.
10. **One Forge app.** No microservices, no external backend. Forge Functions are the backend.

## Time constraints (hard dates, PHT)

| Date | Gate |
|---|---|
| Dec 8 EOD | TWG validation checkpoint (see kill criteria) |
| **Dec 10** | **MVP feature freeze** — whatever works is the product; unfinished work is cut, not debugged |
| Dec 13 | `rovo:mcp` external-flow checkpoint |
| **Dec 15** | **First Devpost submission** (checkpoint; editable until deadline) |
| **Dec 19** | **Hard freeze — no code after this** |
| Dec 20–21 | Video, writeup, install instructions, final submit |
| Dec 22 12:00 PT | Official deadline (do not use) |

## Written kill criteria

- **Dec 8 EOD — TWG dead?** If Teamwork Graph returns zero usable edges on our trial site after scope/query fixes → switch to REST-only mode permanently, drop TWG bonus claim, keep everything else. Do not spend >1 more day debugging TWG.
- **Dec 10 — MVP not demoable end-to-end?** Cut to the smallest loop that works (panel + REST context + one agent action). The demo seeder is never cut — it IS the demo on a fresh site.
- **Dec 13 — `rovo:mcp` not callable externally?** Drop MCP bonus claim; ship agent + panel + TWG path. Do not rebuild the manifest for it.
- **Dec 15 — no first submission?** Submission is the deliverable; polish stops until a Devpost entry exists.
- **Dec 19 — anything not working is deleted or hidden**, not shipped broken. Judges install and test.

## Quality bar (definition of done)

- Fresh-site install → "Seed Demo Context" → full workflow visible in <90s with no instructions beyond Devpost text.
- Every on-screen claim traceable to a source (issue key, page title, accountId). Zero fabricated rationale.
- Empty, permission-denied, and partial-TWG states are designed, not defaulted.
- `npm run lint` / `forge lint` clean; no `console.log` debugging left in resolvers.

## HITL (human-required) items — agents must flag, never fake

- `forge login` (Atlassian account auth, browser flow)
- Provisioning the trial Cloud site with Rovo + org-admin consent for TWG
- Devpost account + final submission click
- Any Marketplace/vendor registration
- Recording the final video voiceover if AI voice is unacceptable to user

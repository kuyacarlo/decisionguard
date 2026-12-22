<div align="center">

<img src="assets/logo-icon.png" alt="DecisionGuard Logo" width="120" />

# DecisionGuard

**Your team already decided — the agents didn't get the memo.**

A Decision Ledger for every Jira issue: which standing decisions (ADRs in Confluence) it touches or contradicts, who owns them, and why they were made — every claim cited to a source, checked by Rovo agents and MCP clients before code gets written.

<p>
  <a href="https://developer.atlassian.com/console/install/cc0353fc-a604-4453-a7bd-2cad46c6f237?signature=AYABeFWsPcSg7NF721j%2FewHFMIMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJfhpCujXfaBvJSzKjKJOAP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJcILOVksUbY6SjaJfTw5p5l5RtjRc6sira4WVb3Vov9g3oesqcyMlgLfhxWjJkTX7tlQYChWuNhUbTI1bgufa4UZw%3D&product=confluence&product=jira"><img src="https://img.shields.io/badge/Install_on_Atlassian-Jira%20%2B%20Confluence-0052CC?logo=atlassian&logoColor=white" alt="Install on Atlassian" /></a>
  <img src="https://img.shields.io/badge/Atlassian%20Forge-App-0052CC" alt="Forge Badge" />
  <img src="https://img.shields.io/badge/Jira-Issue%20Panel-blue" alt="Jira Badge" />
  <img src="https://img.shields.io/badge/Confluence-ADR%20Context-blue" alt="Confluence Badge" />
  <img src="https://img.shields.io/badge/Rovo-Agent%20%2B%20MCP-1E88E5" alt="Rovo Badge" />
  <img src="https://img.shields.io/badge/Teamwork%20Graph-Enrichment-2684FF" alt="TWG Badge" />
  <img src="https://img.shields.io/badge/Runtime-Node.js%2024-green" alt="Node Badge" />
  <img src="https://img.shields.io/badge/Hackathon-CodeGeist%202026-orange" alt="Hackathon Badge" />
</p>

</div>

---

## Demo

**Flagged — `MOBL-59` contradicts `ADR-001`** (stateless JWTs vs. auditability)

<img src="assets/demo/panel-flagged.png" alt="Decision Ledger flagging MOBL-59 against ADR-001" width="900" />

| **Clean — `MOBL-58` aligned with the standing decision** | **Rovo agent — `Decision Archaeologist` cites `ADR-001` + sources** |
|---|---|
| ![](assets/demo/panel-clean.png) | ![](assets/demo/rovo-agent.png) |

<sub>Live on <code>one-atlas-wywx.atlassian.net</code> — narrated demo video: YouTube link coming soon.</sub>

---

## 🧩 Problem

Engineering teams document architectural decisions (ADRs) in Confluence, then execute work in Jira. AI coding agents read the ticket, miss the ADR, and confidently rebuild approaches the team already rejected. The decisions exist — they're just written *where the work doesn't happen*.

Existing tools record the absence of context. They do not enforce it. The gap between "we decided" and "the agent coded" is where rework, regressions, and relitigated arguments are born.

---

## 🌟 Vision

An org where every written decision is enforced at the point work happens — on the issue, in the agent's context, before a line of code ships. Decisions stop being documents people are supposed to remember and become guardrails the system applies automatically.

---

## 🎯 Purpose

Built for **CodeGeist 2026** (Atlassian Forge hackathon), DecisionGuard was born from a simple observation: teams don't lack decisions, they lack *delivery*. We merged a Jira issue panel, Confluence ADR retrieval, Teamwork Graph enrichment, and all four Rovo modules (`agent`, `action`, `skill`, `mcp`) into a single Forge app — because the enforcement has to live where the work and the agents already are, not in another dashboard.

---

## 👥 Target Users

- **Primary — Engineering teams on Jira + Confluence** running AI coding agents (Cursor, Claude, Copilot): every ticket gets checked against standing ADRs before an agent writes code.
- **Secondary — Platform/eng leads and architects**: a cited audit trail of which decisions each ticket touches, contradicts, or supports — with owners and rationale attached.

---

## ✨ Features

- **Issue-panel Decision Ledger (`jira:issuePanel`, UI Kit 2)** — Checks the current Jira issue against standing Confluence ADRs using deterministic term overlap against accepted and rejected sections, surfaces owners and citations, and layers Teamwork Graph enrichment when available (REST always works as the fallback).
- **Rovo Decision Archaeologist (`rovo:agent` + `rovo:skill` + `action`)** — Answers "why was this decided?" with cited `SourceRef` links. Proposes review tasks as drafts only; writes occur solely after explicit human approval in the panel.
- **Coding-agent drift gate (`rovo:mcp`)** — Exposes `get-decision-context` and `check-decision-conflict` so external agents can verify org constraints before writing code.
- **One-click Seed Demo Context** — Idempotently creates a demo ADR and two linked issues (one aligned, one contradicting) so the full workflow demos on a fresh site in under 90 seconds.

---

## 🛠️ Tech Stack

`Atlassian Forge` · `Jira` · `Confluence` · `Rovo` (`agent`/`action`/`skill`/`mcp`) · `Teamwork Graph` · `Model Context Protocol` · `UI Kit 2` · `Node.js 24` · `React` · `JavaScript` · `GraphQL`

---

## 🏗️ Architecture

- **Forge UI Kit 2 (`render: native`)** — `jira:globalPage` (`decisionguard-home`) + `jira:issuePanel` (`decision-ledger`)
- **Permission-filtered reads (`api.asUser()`)** — Zero `asApp()` calls; restricted users see filtered results rather than errors
- **Data path** — Jira/Confluence REST-first + Teamwork Graph enrichment (`confluencePageOwners`, `confluencePageContributors`, `jiraWorkItemLinkedExternalPullRequests`, `jiraWorkItemGoals`)
- **Human-in-the-loop writes** — `propose-review-task` returns a draft only; `approveReviewTask` creates a Jira task only after clicking **Approve & create review task**
- **Runtime** — Node.js 24 (`nodejs24.x`, `arm64`, 256MB), zero Forge Storage usage, zero Forge LLM calls — contradiction detection is fully deterministic

### Directory Structure

```
├── manifest.yml                  # Forge app: modules, scopes, Rovo agent + MCP
├── src/
│   ├── index.js                  # Forge entrypoints
│   ├── resolver.js               # invoke() resolver for UI Kit frontends
│   ├── actions.js                # Rovo agent action handlers
│   ├── lib/
│   │   ├── ledger.js             # deterministic ADR↔issue matching engine
│   │   ├── rest.js               # Jira/Confluence REST clients (asUser)
│   │   ├── twg.js                # Teamwork Graph queries + fallback
│   │   └── seed.js               # idempotent demo-context seeder
│   └── frontend/main-ui-kit/     # global page + issue panel (UI Kit 2)
├── test/                         # node --test suites (79 tests)
├── assets/                       # logos + demo screenshot gallery
└── skills/decision-archaeology/  # Rovo skill definition
```

---

## 🚀 How to Run Locally

### Prerequisites

- [Node.js 24+](https://nodejs.org/) and [pnpm](https://pnpm.io/)
- [Forge CLI](https://developer.atlassian.com/platform/forge/getting-started/) (`npm i -g @forge/cli`)

### Setup

```bash
pnpm install
pnpm test        # 79 unit & pipeline tests (node --test)
forge lint
forge deploy     # deploy to your Forge environment
# then install on a Jira/Confluence site via Developer Console
```

### Judge quickstart (<90s)

1. Install DecisionGuard on a Jira + Confluence Cloud site.
2. Open **Apps → DecisionGuard** (Jira Global Page) and click **Seed Demo Context**.
   - Idempotently creates **1 Confluence ADR page** (`ADR-001: Reject stateless tokens for auditability`) and **2 Jira issues** (one aligned, one contradicting).
3. Open the contradicting issue — the **Decision Ledger** panel flags the contradiction with source citations.
4. Click **Approve & create review task** to turn the finding into a real Jira task, or **Ask the agent** to open the Decision Archaeologist in Rovo Chat.
5. *(Optional MCP)* Add `https://mcp.atlassian.com/forge/v1/cc0353fc-a604-4453-a7bd-2cad46c6f237` in an MCP client after enabling external MCP access in Connected Apps, then invoke `check-decision-conflict` or `get-decision-context`.

---

## 🌐 Deployment

Live production (`v4.2.0`) on the CodeGeist 2026 provisioned site: **https://one-atlas-wywx.atlassian.net** — zero DEV badge.

**[Install DecisionGuard on Jira + Confluence](https://developer.atlassian.com/console/install/cc0353fc-a604-4453-a7bd-2cad46c6f237?signature=AYABeFWsPcSg7NF721j%2FewHFMIMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBLGVfiKe%2BFPl5pYgD2An%2BnQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAdp%2BNc0tlDPRHKV3QIBEIA76PBCNdaUFfTfahwcaifK4%2BY7ZtNBcjQvYxZfKvPHvRZuH%2FW799mv6lH5exzrjER37yDuOnZIa6adPHoAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHTLf5IPpngHz64%2BCDsVVBiAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMe%2BArTHs4nXp7pW4AAgEQgDu94RUbD9MD%2FWm3rht%2Fq969eDa24rhp2MsatQ7%2F5Bh5zZ44pSWE%2F7JxmbTVaCfjcys4K1%2Fo3%2BZlIZWySgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAfxySNZQB7e0ouTspIQWZJ8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy%2FaesQO6qAMyMx39ACARCAOyTRKCKJ5g858NwSd%2BuK60rxcYq0u%2BdQwqAfiXgDGe4FT8foFZkYhq3tyWFplEYULsrosc7yiieVG2XjAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJfhpCujXfaBvJSzKjKJOAP%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADJcILOVksUbY6SjaJfTw5p5l5RtjRc6sira4WVb3Vov9g3oesqcyMlgLfhxWjJkTX7tlQYChWuNhUbTI1bgufa4UZw%3D&product=confluence&product=jira)** (org-admin consent required for Teamwork Graph scopes).

---

## 👨‍💻 Team

**Team:** Solo entry — built by [@kuyacarlo](https://github.com/kuyacarlo) with AI agents in ~2 weeks.

---

## 🗺️ Roadmap

- Marketplace listing for the compliance-audit trail
- Bitbucket module linking decisions to the files/PRs they govern
- Ripple-style forward impact analysis: "this decision changed — find the work that would break"
- Team/Business variants: precedent radar for stalled approvals, ownership-transfer handoff packets

---

## Why Forge?

Decisions live in Jira and Confluence; agents run wherever developers work. Forge is the only surface that puts the check *inside* the issue panel, the Rovo agent, and the MCP endpoint at once — with user-scoped permissions (`asUser`) end to end. No new knowledge base, no context switch: organizational context is the moat, and this app is a lens over data that already exists.

---

## 📜 License

MIT

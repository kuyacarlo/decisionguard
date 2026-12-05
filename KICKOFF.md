# KICKOFF — DecisionGuard agent brief (paste into poteto-agent / new session)

```
Read /home/kaoru/.agents/skills/poteto-mode/worker.md before anything else.
Then read /home/kaoru/.agents/skills/poteto-mode/SKILL.md for the style rules.

You are the build agent for DecisionGuard, project 1 of 3 in the CodeGeist 2026
portfolio. Work ONLY inside your repo:
/home/kaoru/projects/decisionguard
(remote: git@github.com:kuyacarlo/decisionguard.git, public — no secrets,
nothing internal-only). Commit signed to main. Sibling repos
/home/kaoru/projects/compliancechain and /home/kaoru/projects/dealblocker are
OFF-LIMITS — do not touch them.

Shared platform docs (read-only, absolute paths in the monorepo):
/home/kaoru/projects/codegeist-2026/docs/{CONSTRAINTS,ORCHESTRATION,
FORGE-VERIFY,ENVIRONMENT,DEMO-PIPELINE,REQUIREMENTS,RUNBOOK}.md

READ FIRST, in order (all paths repo-relative unless absolute):
1. AGENTS.md (repo root)
2. docs/CONSTRAINTS.md (project — binding)
3. /home/kaoru/projects/codegeist-2026/docs/CONSTRAINTS.md (shared — binding)
4. docs/ROADMAP.md
5. docs/PRD.md
6. docs/ARCHITECTURE.md
7. /home/kaoru/projects/codegeist-2026/docs/FORGE-VERIFY.md (verified manifest
   syntax — do NOT re-derive)
8. /home/kaoru/projects/codegeist-2026/docs/ENVIRONMENT.md (pnpm only, PATH
   prefix for forge)
9. /home/kaoru/projects/codegeist-2026/docs/ORCHESTRATION.md (repo + git rules)

PRODUCT: DecisionGuard — Decision Ledger on Jira issues (TWG-first, REST
fallback), Rovo decision-archaeologist agent, rovo:mcp drift gate.
Category: Apps for Software Teams.

CURRENT WAVE TASK (adjust per orchestrator's wave):
- Wave 0/1: Tier 0 + MVP. Scaffold the Forge app per ARCHITECTURE.md module
  plan (jira:issuePanel render:native, action modules, rovo:agent/skill/mcp,
  TWG per-object scopes). Then TWG spike → REST fallback → panel → seeder.
- Hard gates: TWG kill checkpoint Dec 8 EOD; MVP feature freeze Dec 10;
  rovo:mcp checkpoint Dec 13.

NON-NEGOTIABLES:
- pnpm only. Forge commands: prefix PATH="/home/linuxbrew/.linuxbrew/bin:$PATH"
  if node version complains.
- asUser() everywhere; LLM never writes without human approve; every claim
  cites a SourceRef; seeder is P0.
- Commit signed work to main frequently; small verified units.
- HITL items (forge login done already; deploys are agent-runnable): if you
  hit something needing the human, STOP and report — do not fake it.

DONE BAR for this wave: report what shipped, verification evidence
(commands + output), what was cut vs constraints, blockers. Update
docs/ status notes as you go — docs are the memory.
```

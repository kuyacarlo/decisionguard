# KICKOFF — DecisionGuard agent brief (paste into poteto-agent / new session)

```
Read /home/kaoru/.agents/skills/poteto-mode/worker.md before anything else.
Then read /home/kaoru/.agents/skills/poteto-mode/SKILL.md for the style rules.

You are the build agent for DecisionGuard, project 1 of 3 in the CodeGeist 2026
portfolio. Work ONLY inside the worktree assigned to you:
/home/kaoru/projects/codegeist-2026-wt/decisionguard
(branch: project/decisionguard). If that worktree does not exist yet, work in
/home/kaoru/projects/codegeist-2026/projects/decisionguard and stay strictly
inside that directory.

READ FIRST, in order:
1. AGENTS.md (repo root of your worktree)
2. docs/CONSTRAINTS.md (shared root — binding)
3. docs/ORCHESTRATION.md (worktree + merge rules)
4. projects/decisionguard/AGENTS.md
5. projects/decisionguard/docs/CONSTRAINTS.md
6. projects/decisionguard/docs/PRD.md
7. projects/decisionguard/docs/ARCHITECTURE.md
8. docs/FORGE-VERIFY.md (verified manifest syntax — do NOT re-derive)
9. docs/ENVIRONMENT.md (pnpm only, PATH prefix for forge)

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
- Commit signed work to your branch frequently; small verified units.
- HITL items (forge login done already; deploys are agent-runnable): if you
  hit something needing the human, STOP and report — do not fake it.

DONE BAR for this wave: report what shipped, verification evidence
(commands + output), what was cut vs constraints, blockers. Update
projects/decisionguard/docs/ status notes as you go — docs are the memory.
```

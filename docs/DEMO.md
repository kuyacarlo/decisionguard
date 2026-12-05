# DEMO — DecisionGuard video spec (≤3:00 hard cap)

Judges won't watch past ~3 min; treat 3:00 as the ceiling, target ~2:45. Timestamps are positions in the video, not dates.

## Structure

| Time | Segment | Beat |
|---|---|---|
| 0:00–0:15 | **Sell** | One sentence problem + one sentence promise. "Your team decided something last month. Three tickets still assume the old answer — and now the coding agent is about to rebuild it." |
| 0:15–1:30 | **Key features (live app)** | Three beats, ~25s each: (1) open seeded contradicting issue → Decision Ledger flags the ADR in red; (2) Ask agent → cited "why" + drafted amendment; (3) approve → review task appears in Jira. Optional 4th beat if time: MCP check from a terminal/IDE. |
| 1:30–2:30 | **Explanation** | Why this works: TWG connects decisions↔work↔people; every claim cites a source; permissions respected; agent proposes, human approves. One line on "Runs on Atlassian" (Forge, Rovo, MCP, TWG = all four bonus surfaces). |
| 2:30–3:00 | **Declarations** | Category (Apps for Software Teams), bonus targets (Agents, MCP, TWG), install CTA: "Install free, click Seed Demo Context, see it in 90 seconds." |

## Recording approach (automation-friendly)

Recommended pipeline — real product footage, automated capture:

1. **Playwright script** drives a real browser through the seeded Jira issue → panel → agent → approve flow. Screen-record via Playwright video or `ffmpeg` x11grab. Deterministic, re-runnable, no human timing errors.
2. **Cursor/MCP beat**: terminal capture of `check_decision_conflict` call (scripted, not live-typed).
3. **Voiceover**: AI TTS (ElevenLabs/OpenAI) or recorded voice; script written to the timestamps above. Manual's suggestion of AI-generated SaaS video is acceptable for B-roll only — judges reward real product footage, and implementation is 20% of the score.
4. **Assembly**: ffmpeg/Remotion — titles per segment, no motion graphics needed. Clean > flashy.
5. Re-record cheaply: the whole pipeline reruns after any UI change. Keep `demo/` scripts in repo.

## Seed dependency

Video MUST be shot on the seeded demo context (or live-seeded at recording start). Never mock the UI — judges install and compare.

## Script skeleton (fill during Tier 2)

- VO hook: problem sentence (above), verbatim.
- Panel beat: "This issue contradicts an ADR from four months ago. DecisionGuard caught it before merge."
- Agent beat: "Ask why — it cites the decision, the owner, the date. No invented history."
- Approve beat: "One click turns the finding into a Jira review task. The agent proposes; the human decides."
- MCP beat (if included): "And the same check is available to your coding agent over MCP — Cursor asked, DecisionGuard answered, before a line of code was written."
- Explanation beat: TWG + provenance + permissions, three sentences max.
- Close: category + bonuses + install CTA.

## Pre-flight checklist (Dec 18–19)

- [ ] Fresh profile/browser, fresh site install, seed → workflow in <90s
- [ ] Panel renders all states (flagged, clean, empty, permission-denied)
- [ ] Agent answer cites ≥1 source on screen
- [ ] MCP tool callable from a real MCP client
- [ ] Video ≤3:00, English audio, public YouTube (unlisted OK? — verify Devpost rules; assume public)

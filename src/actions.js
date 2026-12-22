import { getDecisionLedger } from './lib/ledger.js';

// Rovo action + MCP tool handlers. These run headless (no UI Kit context), so
// TWG enrichment is skipped unless the platform supplies cloudId/localId in
// the invocation context. REST path is the guaranteed baseline.

function inputsOf(req) {
  // Forge action modules pass declared inputs directly as the first arg
  // ({ issueKey, ... }); also accept resolver-wrapped { payload: { ... } }.
  const p = req?.payload ?? req ?? {};
  return { ...(p.inputs ?? p.arguments ?? p.input ?? p) };
}

function ctxOf(req, context) {
  const p = req?.payload ?? req ?? {};
  return {
    cloudId: p.cloudId ?? context?.cloudId ?? req?.context?.cloudId,
    localId: p.localId ?? context?.localId ?? req?.context?.localId,
    siteUrl: p.siteUrl ?? context?.siteUrl ?? req?.context?.siteUrl,
  };
}

function stripForAgent(ledger) {
  // Compact, citation-complete view for LLM/MCP consumers.
  return {
    issue: ledger.issue,
    decisions: ledger.entries.map((e) => ({
      title: e.decision.title,
      url: e.decision.url,
      owner: e.decision.ownerName ?? e.decision.ownerAccountId,
      updatedAt: e.decision.updatedAt,
      relation: e.relation,
      confidence: e.confidence,
      sources: e.evidence,
    })),
    twg: { status: ledger.twg?.status ?? 'unknown' },
    generatedAt: ledger.generatedAt,
  };
}

export async function getDecisionContext(req) {
  const { issueKey } = inputsOf(req);
  if (!issueKey) return { error: 'issueKey is required' };
  try {
    const ledger = await getDecisionLedger(issueKey.trim().toUpperCase(), ctxOf(req));
    return stripForAgent(ledger);
  } catch (err) {
    return { error: `Failed to build decision context for ${issueKey}: ${err.message}` };
  }
}

export async function analyzeWhy(req) {
  const { issueKey, question } = inputsOf(req);
  if (!issueKey) return { error: 'issueKey is required' };
  try {
    const ledger = await getDecisionLedger(issueKey.trim().toUpperCase(), ctxOf(req));
    // Deterministic provenance digest: the agent narrates this, it does not
    // invent facts. Every statement maps to a SourceRef.
    const provenance = ledger.entries.map((e) => ({
      decision: e.decision.title,
      decisionUrl: e.decision.url,
      owner: e.decision.ownerName ?? e.decision.ownerAccountId ?? 'unknown',
      lastUpdated: e.decision.updatedAt,
      relationToIssue: e.relation,
      evidence: e.evidence,
    }));
    return {
      issue: ledger.issue,
      question: question ?? null,
      provenance,
      note: provenance.length
        ? 'Cite the decisionUrl and owner for every claim. If provenance is empty, say no recorded decision was found.'
        : 'No decision pages found for this issue. Say so; do not speculate.',
      twg: { status: ledger.twg?.status ?? 'unknown' },
    };
  } catch (err) {
    return { error: `Failed to analyze ${issueKey}: ${err.message}` };
  }
}

export async function checkDecisionConflict(req) {
  const { issueKey, proposedChange } = inputsOf(req);
  if (!issueKey || !proposedChange) {
    return { error: 'issueKey and proposedChange are required' };
  }
  try {
    const ledger = await getDecisionLedger(issueKey.trim().toUpperCase(), ctxOf(req), {
      proposedText: proposedChange,
    });
    // A decision conflicts when the PROPOSED CHANGE text matches its
    // rejected-approach terms. Issue-level `contradicts` relations are reported
    // separately as pre-existing drift, not as verdicts on the proposal.
    const conflicts = ledger.entries.filter((e) => e.proposed?.relation === 'contradicts');
    const issueDrift = ledger.entries.filter(
      (e) => e.relation === 'contradicts' && e.proposed?.relation !== 'contradicts',
    );
    const touches = ledger.entries.filter(
      (e) => e.proposed?.relation !== 'contradicts' && e.relation !== 'contradicts',
    );
    const fmtDecision = (e) => ({
      title: e.decision.title,
      url: e.decision.url,
      owner: e.decision.ownerName ?? e.decision.ownerAccountId,
      matchedRejectedTerms: e.proposed?.matchedRejected ?? [],
      evidence: e.evidence,
    });
    return {
      verdict: {
        issue: ledger.issue.key,
        proposedChange,
        conflict: conflicts.length > 0,
        conflictingDecisions: conflicts.map(fmtDecision),
        issueLevelConflicts: issueDrift.map((e) => ({
          title: e.decision.title,
          url: e.decision.url,
          note: 'The issue text itself already matches this decision\'s rejected approaches.',
          evidence: e.evidence,
        })),
        relatedDecisions: touches.map((e) => ({
          title: e.decision.title,
          url: e.decision.url,
          relation: e.proposed?.relation ?? e.relation,
        })),
        rationale: conflicts.length
          ? `The proposed change matches rejected-approach terms on ${conflicts.length} standing decision(s). Review the cited sources before proceeding.`
          : issueDrift.length
            ? 'The proposed change does not match rejected terms, but the issue itself already conflicts with a standing decision.'
            : touches.length
              ? 'No contradiction detected against recorded decisions, but related decisions exist. Review them before proceeding.'
              : 'No standing decisions found for this issue. Absence of evidence is not evidence of safety.',
        suggestedAction: conflicts.length
          ? 'Surface the conflicting decision to the issue owner before implementing.'
          : issueDrift.length
            ? 'Resolve the existing issue-level conflict, then re-check.'
            : 'Proceed, noting which decisions were checked.',
        sources: ledger.entries.flatMap((e) => e.evidence),
      },
      twg: { status: ledger.twg?.status ?? 'unknown' },
    };
  } catch (err) {
    return { error: `Failed to check conflict for ${issueKey}: ${err.message}` };
  }
}

// CREATE-verb action: returns a DRAFT only. The actual Jira write happens via
// the approveReviewTask resolver after an explicit human click. This function
// deliberately performs no writes.
export async function proposeReviewTask(req) {
  const { issueKey, decisionRef, rationale } = inputsOf(req);
  if (!issueKey) return { error: 'issueKey is required' };
  const key = issueKey.trim().toUpperCase();
  return {
    draft: {
      summary: `[DecisionGuard] Review conflict: ${key} vs ${decisionRef ?? 'standing decision'}`,
      description:
        `DecisionGuard flagged a possible conflict on ${key}.\n\n` +
        `Decision reference: ${decisionRef ?? 'unknown'}\n` +
        `Rationale: ${rationale ?? 'see Decision Ledger panel'}\n\n` +
        `This task was drafted by the Decision Archaeologist agent and requires human approval before creation.`,
      issueKey: key,
      labels: ['decisionguard-review'],
    },
    requiresHumanApproval: true,
    note: 'Nothing was created. A human must approve in the Jira issue panel.',
  };
}

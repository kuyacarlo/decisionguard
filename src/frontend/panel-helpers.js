// Pure helpers for the issue panel, kept JSX-free so they run under plain
// node --test. The view-context issueKey lookup is a 3-way fallback because
// the exact field names differ across Forge UI Kit versions — regression
// cover this.

export function issueKeyFromContext(ctx) {
  return (
    ctx?.extension?.issue?.key ??
    ctx?.extension?.jira?.issue?.key ??
    ctx?.extension?.issueKey ??
    null
  );
}

// Builds the approveReviewTask payload for a flagged ledger entry. The click
// on "Approve & create review task" IS the human approval — this only drafts.
export function buildReviewTaskDraft(issueKey, entry) {
  const d = entry.decision;
  return {
    sourceIssueKey: issueKey,
    draft: {
      summary: `[DecisionGuard] Review conflict: ${issueKey} vs ${d.title}`,
      description:
        `DecisionGuard flagged a possible conflict.\n\n` +
        `Decision: ${d.title}\n${d.url}\n` +
        `Owner: ${d.ownerName ?? d.ownerAccountId ?? 'unknown'}\n` +
        `Relation: ${entry.relation} (confidence ${entry.confidence ?? 'unknown'})\n\n` +
        `Evidence:\n${(entry.evidence ?? [])
          .map(
            (s) =>
              `- ${s.type} ${s.id}${s.title ? ` — ${s.title}` : ''}${s.excerpt ? ` (${s.excerpt})` : ''}`,
          )
          .join('\n')}\n\n` +
        `Approved by a human reviewer via DecisionGuard.`,
      labels: ['decisionguard-review'],
    },
  };
}

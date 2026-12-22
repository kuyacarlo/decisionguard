import { test } from 'node:test';
import assert from 'node:assert/strict';
import { issueKeyFromContext, buildReviewTaskDraft } from '../src/frontend/panel-helpers.js';

// issueKeyFromContext: the panel depends on this 3-way fallback because the
// view-context shape varies across UI Kit versions (BUILD-STATUS flags it as
// the remaining render risk).

test('issueKeyFromContext reads extension.issue.key first', () => {
  const ctx = {
    extension: {
      issue: { key: 'ENG-1' },
      jira: { issue: { key: 'ENG-2' } },
      issueKey: 'ENG-3',
    },
  };
  assert.equal(issueKeyFromContext(ctx), 'ENG-1');
});

test('issueKeyFromContext falls back through jira.issue.key then issueKey', () => {
  assert.equal(
    issueKeyFromContext({ extension: { jira: { issue: { key: 'ENG-2' } }, issueKey: 'ENG-3' } }),
    'ENG-2',
  );
  assert.equal(issueKeyFromContext({ extension: { issueKey: 'ENG-3' } }), 'ENG-3');
});

test('issueKeyFromContext returns null when nothing matches', () => {
  assert.equal(issueKeyFromContext(null), null);
  assert.equal(issueKeyFromContext({}), null);
  assert.equal(issueKeyFromContext({ extension: {} }), null);
  assert.equal(issueKeyFromContext({ extension: { issue: {} } }), null);
});

// buildReviewTaskDraft: payload contract with the approveReviewTask resolver.

const ENTRY = {
  relation: 'contradicts',
  confidence: 'high',
  decision: {
    title: 'ADR-001: Reject stateless tokens for auditability',
    url: 'https://site.test/wiki/spaces/ENG/pages/200',
    ownerName: 'JC Santos',
    ownerAccountId: 'owner-1',
  },
  evidence: [
    {
      type: 'confluence-page',
      id: '200',
      title: 'ADR-001',
      excerpt: 'Rejected-approach terms matched issue text: stateless',
    },
    { type: 'jira-issue', id: 'id-ENG-31', title: 'ENG-31: thing' },
  ],
};

test('buildReviewTaskDraft produces the resolver payload shape', () => {
  const payload = buildReviewTaskDraft('ENG-31', ENTRY);
  assert.equal(payload.sourceIssueKey, 'ENG-31');
  assert.equal(
    payload.draft.summary,
    '[DecisionGuard] Review conflict: ENG-31 vs ADR-001: Reject stateless tokens for auditability',
  );
  assert.deepEqual(payload.draft.labels, ['decisionguard-review']);

  const d = payload.draft.description;
  assert.match(d, /Decision: ADR-001: Reject stateless tokens/);
  assert.match(d, /Owner: JC Santos/);
  assert.match(d, /Relation: contradicts \(confidence high\)/);
  assert.match(d, /- confluence-page 200 — ADR-001 \(Rejected-approach terms matched/);
  assert.match(d, /- jira-issue id-ENG-31 — ENG-31: thing/);
  assert.match(d, /Approved by a human reviewer via DecisionGuard\./);
});

test('buildReviewTaskDraft falls back to accountId and tolerates missing evidence', () => {
  const entry = {
    relation: 'touches',
    decision: { title: 'ADR-9', url: 'u', ownerName: null, ownerAccountId: 'acct-9' },
  };
  const payload = buildReviewTaskDraft('ENG-2', entry);
  assert.match(payload.draft.description, /Owner: acct-9/);
  assert.match(payload.draft.description, /confidence unknown/);
  assert.match(payload.draft.description, /Evidence:\n+Approved/, 'empty evidence list collapses cleanly');
});

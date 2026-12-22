import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  installMock,
  makeSite,
  jiraIssue,
  confluencePage,
} from './helpers.mjs';

const {
  getDecisionContext,
  analyzeWhy,
  checkDecisionConflict,
  proposeReviewTask,
} = await import('../src/actions.js');

const ADR_BODY = `
<h2>Context</h2>
<p>We need caller identity on every service-to-service call for audit and incident review.</p>
<h2>Decision</h2>
<p>Use opaque server-side sessions with server-stored metadata. Every token must resolve to a server-side record so we can revoke access and answer "who did what" without guessing.</p>
<h2>Rejected approaches</h2>
<p>Do not adopt stateless JWT tokens or any self-contained token that carries its own authorization claims. Stateless tokens cannot be revoked before expiry and hide the acting principal from our audit trail. Do not use signed-but-stateless API keys for user-scoped calls either.</p>
<h2>Consequences</h2>
<p>Session store becomes a hard dependency; token verification requires a lookup. Accepted: auditability beats marginal latency here.</p>
`;

const ADR_PAGE = () =>
  confluencePage('200', {
    title: 'ADR-001: Reject stateless tokens for auditability',
    labels: ['decisionguard-decision', 'adr'],
    body: ADR_BODY,
    versionBy: { accountId: 'owner-1', displayName: 'JC Santos' },
  });

const CONTRADICTING = {
  summary: 'Auth: switch service tokens to stateless JWTs for performance',
  description:
    'Proposal: replace session tokens with self-contained stateless JWT tokens ' +
    'to cut auth latency. Note this relates to ADR-001 which rejected stateless tokens.',
};
const ALIGNED = {
  summary: 'Auth: rotate opaque server-side sessions per ADR-001',
  description: 'Implements the accepted decision: server-side sessions with revocable metadata.',
};

let site;
beforeEach(() => {
  site = makeSite({ siteUrl: 'https://site.test' });
  installMock(site);
});

// --- getDecisionContext -----------------------------------------------------

test('getDecisionContext returns citation-complete agent view', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const out = await getDecisionContext({ payload: { inputs: { issueKey: 'ENG-31' } } });
  assert.equal(out.issue.key, 'ENG-31');
  assert.equal(out.decisions.length, 1);
  const d = out.decisions[0];
  assert.equal(d.relation, 'contradicts');
  assert.equal(d.confidence, 'high');
  assert.equal(d.owner, 'JC Santos');
  assert.ok(d.sources.length >= 2, 'every decision carries SourceRefs');
  assert.equal(out.twg.status, 'skipped');
  assert.ok(out.generatedAt);
});

test('getDecisionContext accepts every known input envelope', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-30': jiraIssue('ENG-30', ALIGNED) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  for (const payload of [
    { inputs: { issueKey: 'eng-30' } },
    { arguments: { issueKey: 'eng-30' } },
    { input: { issueKey: 'eng-30' } },
    { issueKey: 'eng-30' },
  ]) {
    const out = await getDecisionContext({ payload });
    assert.equal(out.issue?.key, 'ENG-30', `envelope ${JSON.stringify(Object.keys(payload))}`);
  }
});

test('getDecisionContext requires issueKey and uppercases it', async () => {
  assert.deepEqual(await getDecisionContext({ payload: {} }), {
    error: 'issueKey is required',
  });
  assert.deepEqual(await getDecisionContext({}), { error: 'issueKey is required' });
});

test('getDecisionContext surfaces backend failure as error, never throws', async () => {
  site.jira = async () => {
    throw new Error('jira exploded');
  };
  installMock(site);
  const out = await getDecisionContext({ payload: { issueKey: 'ENG-1' } });
  assert.match(out.error, /Failed to build decision context for ENG-1: .*jira exploded/);
});

// --- analyzeWhy -------------------------------------------------------------

test('analyzeWhy returns provenance digest with sources and guidance note', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const out = await analyzeWhy({
    payload: { inputs: { issueKey: 'ENG-31', question: 'why sessions?' } },
  });
  assert.equal(out.question, 'why sessions?');
  assert.equal(out.provenance.length, 1);
  const p = out.provenance[0];
  assert.equal(p.decision, 'ADR-001: Reject stateless tokens for auditability');
  assert.equal(p.owner, 'JC Santos');
  assert.equal(p.relationToIssue, 'contradicts');
  assert.ok(p.decisionUrl.includes('/wiki/'));
  assert.ok(p.evidence.length >= 2);
  assert.match(out.note, /Cite the decisionUrl/);
});

test('analyzeWhy tells the agent to say "no decision found" when empty', async () => {
  site = makeSite({ siteUrl: 'https://site.test' });
  installMock(site);
  const out = await analyzeWhy({ payload: { issueKey: 'ENG-1' } });
  // ENG-1 doesn't exist in this site; ledger resolves with empty entries.
  assert.deepEqual(out.provenance, []);
  assert.match(out.note, /No decision pages found/);
});

// --- checkDecisionConflict --------------------------------------------------

function conflictSite() {
  return makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-30': jiraIssue('ENG-30', ALIGNED) },
    pages: { 200: ADR_PAGE() },
  });
}

test('checkDecisionConflict: proposed change matching rejected terms => conflict', async () => {
  site = conflictSite();
  installMock(site);

  const out = await checkDecisionConflict({
    payload: { inputs: { issueKey: 'ENG-30', proposedChange: 'use stateless JWT tokens' } },
  });
  const v = out.verdict;
  assert.equal(v.conflict, true);
  assert.equal(v.conflictingDecisions.length, 1);
  assert.ok(v.conflictingDecisions[0].matchedRejectedTerms.includes('stateless'));
  assert.match(v.rationale, /rejected-approach terms/);
  assert.match(v.suggestedAction, /Surface the conflicting decision/);
  assert.ok(v.sources.length >= 2);
});

test('checkDecisionConflict: compliant proposal => no conflict, related decisions listed', async () => {
  site = conflictSite();
  installMock(site);

  const out = await checkDecisionConflict({
    payload: {
      inputs: {
        issueKey: 'ENG-30',
        proposedChange: 'rotate opaque server-side sessions with revocable metadata',
      },
    },
  });
  const v = out.verdict;
  assert.equal(v.conflict, false);
  assert.equal(v.issueLevelConflicts.length, 0);
  assert.ok(v.relatedDecisions.length >= 1, 'related decision still surfaced');
  assert.match(v.rationale, /No contradiction detected/);
});

test('checkDecisionConflict bug-3 regression: issue drift reported separately from verdict', async () => {
  // ENG-31's own text contradicts the ADR. A compliant proposal must NOT be
  // reported as a conflict — the issue-level drift is reported separately.
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const out = await checkDecisionConflict({
    payload: {
      inputs: {
        issueKey: 'ENG-31',
        proposedChange: 'keep opaque server-side sessions with revocable metadata',
      },
    },
  });
  const v = out.verdict;
  assert.equal(v.conflict, false, 'compliant proposal is not a conflict');
  assert.equal(v.issueLevelConflicts.length, 1, 'pre-existing drift still reported');
  assert.equal(v.issueLevelConflicts[0].title, 'ADR-001: Reject stateless tokens for auditability');
  assert.match(v.rationale, /issue itself already conflicts/);
});

test('checkDecisionConflict requires both inputs', async () => {
  assert.deepEqual(await checkDecisionConflict({ payload: {} }), {
    error: 'issueKey and proposedChange are required',
  });
  assert.deepEqual(
    await checkDecisionConflict({ payload: { inputs: { issueKey: 'ENG-1' } } }),
    { error: 'issueKey and proposedChange are required' },
  );
});

test('checkDecisionConflict with no decisions found says absence of evidence', async () => {
  site = makeSite({ siteUrl: 'https://site.test' });
  installMock(site);
  const out = await checkDecisionConflict({
    payload: { inputs: { issueKey: 'ENG-1', proposedChange: 'anything at all' } },
  });
  assert.equal(out.verdict.conflict, false);
  assert.match(out.verdict.rationale, /Absence of evidence is not evidence of safety/);
});

// --- proposeReviewTask ------------------------------------------------------

test('proposeReviewTask returns a draft only — performs zero writes', async () => {
  site = conflictSite();
  installMock(site);

  const out = await proposeReviewTask({
    payload: {
      inputs: {
        issueKey: 'eng-31',
        decisionRef: 'ADR-001',
        rationale: 'matches rejected stateless-token terms',
      },
    },
  });
  assert.equal(out.requiresHumanApproval, true);
  assert.match(out.note, /Nothing was created/);
  assert.equal(out.draft.issueKey, 'ENG-31');
  assert.match(out.draft.summary, /ENG-31 vs ADR-001/);
  assert.match(out.draft.description, /ADR-001/);
  assert.match(out.draft.description, /requires human approval/);
  assert.deepEqual(out.draft.labels, ['decisionguard-review']);

  const writes = site.jiraCalls.filter((c) => c.method === 'POST');
  assert.equal(writes.length, 0, 'propose must never write');
});

test('proposeReviewTask tolerates missing optional fields', async () => {
  const out = await proposeReviewTask({ payload: { issueKey: 'ENG-9' } });
  assert.equal(out.draft.issueKey, 'ENG-9');
  assert.match(out.draft.summary, /standing decision/);
});

test('proposeReviewTask requires issueKey', async () => {
  assert.deepEqual(await proposeReviewTask({ payload: {} }), {
    error: 'issueKey is required',
  });
});

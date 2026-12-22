import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  installMock,
  makeSite,
  res,
  jiraIssue,
  confluencePage,
} from './helpers.mjs';

const { handler } = await import('../src/resolver.js');

const ADR_BODY = `
<h2>Decision</h2>
<p>Use opaque server-side sessions with server-stored metadata.</p>
<h2>Rejected approaches</h2>
<p>Do not adopt stateless JWT tokens or any self-contained token that carries its own authorization claims.</p>
`;

const ADR_PAGE = () =>
  confluencePage('200', {
    title: 'ADR-001: Reject stateless tokens for auditability',
    labels: ['decisionguard-decision', 'adr'],
    body: ADR_BODY,
  });

const call = (functionKey, payload = {}, context = {}) =>
  handler({ call: { functionKey, payload }, context });

let site;
beforeEach(() => {
  site = makeSite({ siteUrl: 'https://site.test' });
  installMock(site);
});

test('getDecisionLedger dispatches and returns the ledger', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: {
      'ENG-31': jiraIssue('ENG-31', {
        summary: 'Auth: switch service tokens to stateless JWTs for performance',
        description: 'Proposal: self-contained stateless JWT tokens to cut auth latency. Relates to ADR-001 which rejected stateless tokens.',
      }),
    },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const out = await call('getDecisionLedger', { issueKey: 'ENG-31' });
  assert.equal(out.issue.key, 'ENG-31');
  assert.equal(out.entries[0].relation, 'contradicts');
});

test('getDecisionLedger requires issueKey', async () => {
  const out = await call('getDecisionLedger', {});
  assert.deepEqual(out, { error: 'issueKey is required' });
});

test('getDecisionLedger converts backend exceptions into error payloads', async () => {
  site.jira = async () => {
    throw new Error('jira down');
  };
  installMock(site);
  const out = await call('getDecisionLedger', { issueKey: 'ENG-1' });
  assert.match(out.error, /Failed to load decision ledger: .*jira down/);
});

test('seedDemoContext dispatches through the resolver', async () => {
  const out = await call('seedDemoContext', {});
  assert.equal(out.reused, false);
  assert.equal(site.createdIssues.length, 2);
});

test('seedDemoContext wraps failures as error payloads', async () => {
  site = makeSite({ siteUrl: 'https://site.test', spaces: [] });
  installMock(site);
  const out = await call('seedDemoContext', {});
  assert.match(out.error, /Seed failed: No Confluence space visible/);
});

test('approveReviewTask creates a Task in the source issue project with ADF body', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: {
      'ENG-31': jiraIssue('ENG-31', { summary: 'conflicting issue' }),
      'ENG-77': jiraIssue('ENG-77', { project: 'OPS' }), // decoy: must NOT be used
    },
    projects: [{ key: 'ENG', name: 'Engineering' }],
    issueTypes: { ENG: [{ name: 'Task' }] },
  });
  // Source issue lives in project ENG (default from key prefix).
  installMock(site);

  const out = await call('approveReviewTask', {
    sourceIssueKey: 'ENG-31',
    draft: {
      summary: '[DecisionGuard] Review conflict: ENG-31 vs ADR-001',
      description: 'DecisionGuard flagged a possible conflict.\n\nEvidence line one.\nEvidence line two.',
      labels: ['decisionguard-review', 'custom-label'],
    },
  });

  assert.equal(out.created, true);
  assert.equal(out.issueKey, 'ENG-1');
  assert.equal(out.browseUrl, '/browse/ENG-1');

  const created = site.createdIssues.at(-1);
  assert.equal(created.body.fields.project.key, 'ENG', 'lands in source project');
  assert.equal(created.body.fields.issuetype.name, 'Task');
  assert.equal(created.body.fields.summary, '[DecisionGuard] Review conflict: ENG-31 vs ADR-001');
  assert.deepEqual(created.body.fields.labels, ['decisionguard-review', 'custom-label']);

  const doc = created.body.fields.description;
  assert.equal(doc.type, 'doc');
  // Paragraphs split on blank lines; single newlines become hardBreaks.
  const texts = JSON.stringify(doc);
  assert.match(texts, /hardBreak/);
  assert.match(texts, /Approved by a human reviewer via DecisionGuard\. Source issue: ENG-31/);
});

test('approveReviewTask defaults labels when draft omits them', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-31': jiraIssue('ENG-31') },
    issueTypes: { ENG: [{ name: 'Task' }] },
  });
  installMock(site);

  const out = await call('approveReviewTask', {
    sourceIssueKey: 'ENG-31',
    draft: { summary: 'Review this' },
  });
  assert.equal(out.created, true);
  assert.deepEqual(site.createdIssues.at(-1).body.fields.labels, ['decisionguard-review']);
});

test('approveReviewTask validates required fields', async () => {
  assert.deepEqual(await call('approveReviewTask', {}), {
    error: 'draft.summary and sourceIssueKey are required',
  });
  assert.deepEqual(
    await call('approveReviewTask', { sourceIssueKey: 'ENG-1', draft: {} }),
    { error: 'draft.summary and sourceIssueKey are required' },
  );
  assert.equal(site.createdIssues.length, 0, 'no write attempted on invalid input');
});

test('approveReviewTask errors when source project cannot be resolved', async () => {
  site.jira = async (path) => {
    if (String(path).includes('/issue/ENG-404')) return res(404, { errorMessages: ['nf'] });
    return res(200, { fields: {} }); // no project key
  };
  installMock(site);

  const out = await call('approveReviewTask', {
    sourceIssueKey: 'ENG-404',
    draft: { summary: 'x' },
  });
  assert.deepEqual(out, { error: 'Could not resolve project for source issue' });
});

test('approveReviewTask reports Jira create failure status', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    issues: { 'ENG-31': jiraIssue('ENG-31') },
    issueTypes: { ENG: [{ name: 'Task' }] },
  });
  const base = site.jira;
  site.jira = async (path, opts = {}) =>
    opts.method === 'POST' && String(path) === '/rest/api/3/issue'
      ? res(400, { errorMessages: ['summary required'] })
      : base(path, opts);
  installMock(site);

  const out = await call('approveReviewTask', {
    sourceIssueKey: 'ENG-31',
    draft: { summary: 'x' },
  });
  assert.deepEqual(out, { error: 'Task creation failed (400)' });
});

test('unknown function key rejects', async () => {
  await assert.rejects(call('noSuchFunction', {}), /no definition for 'noSuchFunction'/);
});

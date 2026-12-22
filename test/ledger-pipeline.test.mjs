import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  installMock,
  makeSite,
  res,
  jiraIssue,
  confluencePage,
  twgOk,
  twgErrors,
} from './helpers.mjs';

const { getDecisionLedger } = await import('../src/lib/ledger.js');

// Mirrors the seeded demo ADR (src/lib/seed.js ADR_BODY). If the seed body
// changes, update here — the relation rules are the contract.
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
    labels: ['decisionguard-decision', 'adr', 'decisionguard-demo'],
    body: ADR_BODY,
    versionBy: { accountId: 'owner-1', displayName: 'JC Santos' },
  });

const CONTRADICTING = {
  summary: 'Auth: switch service tokens to stateless JWTs for performance',
  description:
    'Proposal: replace session tokens with self-contained stateless JWT tokens ' +
    'to cut auth latency. Note this relates to ADR-001 which rejected stateless ' +
    'tokens for auditability.',
};

const ALIGNED_QUOTE = {
  // Regression for the false-contradicts bug: quoting the ADR title surfaces
  // rejected terms, but accepted-term hits must outnumber them.
  summary: 'Auth: rotate opaque server-side sessions per ADR-001',
  description:
    'Implements ADR-001: Reject stateless tokens for auditability — we keep ' +
    'opaque server-side sessions with revocable metadata.',
};

function siteWith({ issues, pages, remoteLinks, twg } = {}) {
  return makeSite({
    issues,
    pages,
    remoteLinks,
    twg,
    siteUrl: 'https://site.test',
  });
}

let site;
beforeEach(() => {
  site = siteWith({});
  installMock(site);
});

test('contradicting issue flags the ADR as contradicts with high confidence', async () => {
  site = siteWith({
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-31');
  assert.equal(ledger.issue.key, 'ENG-31');
  assert.equal(ledger.entries.length, 1);
  const e = ledger.entries[0];
  assert.equal(e.relation, 'contradicts');
  assert.equal(e.confidence, 'high');
  assert.equal(e.decision.id, '200');
  assert.equal(e.decision.ownerName, 'JC Santos');
  assert.equal(e.decision.ownerAccountId, 'owner-1');
  assert.ok(e.evidence.length >= 2, 'decision + issue SourceRefs present');
  assert.equal(e.evidence[0].type, 'confluence-page');
  assert.equal(e.evidence[1].type, 'jira-issue');
  assert.match(e.evidence[0].excerpt, /Rejected-approach terms matched/);
  assert.equal(ledger.twg.status, 'skipped', 'no cloudId/localId -> TWG skipped');
});

test('issue quoting the ADR title with accepted terms does NOT flag contradicts', async () => {
  site = siteWith({
    issues: { 'ENG-30': jiraIssue('ENG-30', ALIGNED_QUOTE) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-30');
  assert.equal(ledger.entries.length, 1);
  assert.notEqual(
    ledger.entries[0].relation,
    'contradicts',
    'accepted-term hits must outnumber rejected-term hits (bug-2 regression)',
  );
});

test('decision page only earns an entry when connected to the issue', async () => {
  site = siteWith({
    issues: { 'ENG-40': jiraIssue('ENG-40', ALIGNED_QUOTE) },
    pages: {
      200: ADR_PAGE(),
      // Unrelated decision page: no mention of ENG-40, no remote link, no
      // term overlap -> must be excluded, not shown as a stray 'touches'.
      201: confluencePage('201', {
        title: 'ADR-003: Log retention policy',
        labels: ['adr'],
        body: '<h2>Decision</h2><p>Retain application logs for one quarter.</p><h2>Rejected approaches</h2><p>Avoid unbounded log retention.</p>',
      }),
    },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-40');
  const ids = ledger.entries.map((e) => e.decision.id);
  assert.ok(!ids.includes('201'), `unconnected decision page must be excluded, got ${ids}`);
});

test('decision page mentioning the issue key with no term overlap is touches', async () => {
  site = siteWith({
    issues: { 'ENG-40': jiraIssue('ENG-40', ALIGNED_QUOTE) },
    pages: {
      202: confluencePage('202', {
        title: 'ADR-002: Deploy freeze windows',
        labels: ['adr'],
        body: '<h2>Decision</h2><p>Freeze deploys on Fridays. See ENG-40 for rollout.</p>',
      }),
    },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-40');
  assert.equal(ledger.entries.length, 1);
  assert.equal(ledger.entries[0].relation, 'touches');
  assert.equal(ledger.entries[0].confidence, 'medium');
});

test('remote link alone connects a decision page (linked -> supports)', async () => {
  site = siteWith({
    issues: { 'ENG-40': jiraIssue('ENG-40', ALIGNED_QUOTE) },
    pages: {
      203: confluencePage('203', {
        title: 'ADR-004: Naming conventions',
        labels: ['adr'],
        body: '<p>Use kebab-case for service names.</p>',
      }),
    },
    remoteLinks: {
      'ENG-40': [
        { object: { url: 'https://site.test/wiki/spaces/ENG/pages/203' }, relationship: 'mentioned in' },
      ],
    },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-40');
  assert.equal(ledger.entries.length, 1);
  assert.equal(ledger.entries[0].relation, 'supports');
  assert.match(ledger.entries[0].evidence[0].excerpt, /links to this decision page/);
});

test('permission-denied decision page is skipped, not fabricated', async () => {
  site = siteWith({
    issues: { 'ENG-40': jiraIssue('ENG-40', ALIGNED_QUOTE) },
    pages: {
      204: confluencePage('204', {
        title: 'ADR-005: Secret rotation cadence',
        labels: ['adr'],
        body: '<h2>Decision</h2><p>Rotate secrets quarterly.</p><p>Applies to ENG-40.</p>',
      }),
    },
  });
  // Search still finds the page, but the content fetch 403s.
  const base = site.confluence;
  site.confluence = async (path, opts) =>
    String(path).includes('/content/204') ? res(403, { message: 'Forbidden' }) : base(path, opts);
  installMock(site);

  const ledger = await getDecisionLedger('ENG-40');
  assert.equal(ledger.entries.length, 0, 'inaccessible page must not produce an entry');
});

test('no decision pages -> empty ledger with issue context intact', async () => {
  site = siteWith({ issues: { 'ENG-40': jiraIssue('ENG-40', ALIGNED_QUOTE) } });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-40');
  assert.deepEqual(ledger.entries, []);
  assert.equal(ledger.issue.key, 'ENG-40');
  assert.equal(ledger.issue.projectKey, 'ENG');
  assert.equal(ledger.twg.status, 'skipped');
  assert.ok(ledger.generatedAt);
});

test('contradictions sort before supports before touches', async () => {
  site = siteWith({
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: {
      200: ADR_PAGE(),
      205: confluencePage('205', {
        title: 'ADR-006: Deploy freeze windows',
        labels: ['adr'],
        body: '<h2>Decision</h2><p>Freeze deploys on Fridays. See ENG-31.</p>',
      }),
    },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-31');
  assert.ok(ledger.entries.length >= 2);
  assert.equal(ledger.entries[0].relation, 'contradicts');
  const ranks = { contradicts: 0, supports: 1, touches: 2 };
  const sorted = ledger.entries.every(
    (e, i) => i === 0 || ranks[ledger.entries[i - 1].relation] <= ranks[e.relation],
  );
  assert.ok(sorted, 'entries must be sorted contradicts < supports < touches');
});

test('proposedText scores each entry and reports matched rejected terms', async () => {
  site = siteWith({
    issues: { 'ENG-30': jiraIssue('ENG-30', ALIGNED_QUOTE) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-30', {}, { proposedText: 'use stateless JWT tokens' });
  const e = ledger.entries[0];
  assert.ok(e.proposed, 'proposed evaluation present');
  assert.equal(e.proposed.relation, 'contradicts');
  assert.ok(e.proposed.matchedRejected.includes('stateless'));
  assert.ok(e.proposed.matchedRejected.includes('tokens'));
});

test('proposedText that complies does not contradict', async () => {
  site = siteWith({
    issues: { 'ENG-30': jiraIssue('ENG-30', ALIGNED_QUOTE) },
    pages: { 200: ADR_PAGE() },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-30', {}, {
    proposedText: 'rotate opaque server-side sessions with revocable metadata',
  });
  assert.notEqual(ledger.entries[0].proposed.relation, 'contradicts');
});

test('TWG context enriches owners and reports probe status', async () => {
  site = siteWith({
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: { 200: ADR_PAGE() },
    twg: {
      probepageowners: twgOk({
        confluencePageOwners: { edges: [{ node: { accountId: 'a1', name: 'Probe Owner' } }] },
      }),
      pageowners: twgOk({
        confluencePageOwners: { edges: [{ node: { accountId: 'a1', name: 'Page Owner' } }] },
      }),
      pagecontributors: twgOk({ confluencePageContributors: { edges: [] } }),
      issueprs: twgOk({ jiraWorkItemLinkedExternalPullRequests: { edges: [] } }),
      issuegoals: twgOk({ jiraWorkItemGoals: { edges: [] } }),
    },
  });
  installMock(site);

  const ctx = { cloudId: 'cloud-1', localId: 'l1', siteUrl: 'https://site.test' };
  const ledger = await getDecisionLedger('ENG-31', ctx);
  assert.equal(ledger.twg.status, 'ok');
  assert.equal(ledger.entries[0].decision.twgOwners[0].name, 'Page Owner');
  assert.equal(ledger.twg.issueEdges.status, 'ok');
  // Probe must target the top-ranked entry's page ARI.
  const probe = site.twgCalls.find((c) => c.short === 'probepageowners');
  assert.equal(probe.variables.id, 'ari:cloud:confluence:cloud-1:page/200');
  assert.equal(probe.headers['X-Query-Context'], 'ari:cloud:jira::site/cloud-1');
});

test('TWG failure degrades to REST path with error status surfaced', async () => {
  site = siteWith({
    issues: { 'ENG-31': jiraIssue('ENG-31', CONTRADICTING) },
    pages: { 200: ADR_PAGE() },
    twg: {
      probepageowners: twgErrors('missing scope'),
      pageowners: twgErrors('missing scope'),
      pagecontributors: twgErrors('missing scope'),
      issueprs: twgErrors('missing scope'),
      issuegoals: twgErrors('missing scope'),
    },
  });
  installMock(site);

  const ledger = await getDecisionLedger('ENG-31', {
    cloudId: 'cloud-1',
    localId: 'l1',
    siteUrl: 'https://site.test',
  });
  // REST data still complete; TWG reports the failure instead of fabricating.
  assert.equal(ledger.entries.length, 1);
  assert.equal(ledger.entries[0].relation, 'contradicts');
  assert.equal(ledger.twg.status, 'error');
  assert.deepEqual(ledger.entries[0].decision.twgOwners, []);
});

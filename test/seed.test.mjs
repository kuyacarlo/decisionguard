import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  installMock,
  makeSite,
  res,
  jiraIssue,
  confluencePage,
} from './helpers.mjs';

const { seedDemoContext } = await import('../src/lib/seed.js');

const CTX = { siteUrl: 'https://site.test' };

const DEMO_PAGE = () =>
  confluencePage('300', {
    title: 'ADR-001: Reject stateless tokens for auditability',
    labels: ['decisionguard-demo', 'decisionguard-decision', 'adr'],
    body: '<p>demo adr</p>',
  });

const ALIGNED = () =>
  jiraIssue('ENG-90', {
    summary: 'Auth: rotate opaque server-side sessions per ADR-001',
    labels: ['decisionguard-demo'],
  });
const CONTRADICTING = () =>
  jiraIssue('ENG-91', {
    summary: 'Auth: switch service tokens to stateless JWTs for performance',
    labels: ['decisionguard-demo'],
  });

let site;
beforeEach(() => {
  site = makeSite({ siteUrl: 'https://site.test' });
  installMock(site);
});

test('fresh seed creates ADR page, aligned + contradicting issues, remote link', async () => {
  const out = await seedDemoContext(CTX);

  assert.equal(out.reused, false);
  assert.equal(out.message, 'Demo context ready. Open the contradicting issue to see the Decision Ledger flag it.');
  assert.equal(site.createdPages.length, 1);
  const pageBody = site.createdPages[0].body;
  assert.equal(pageBody.title, 'ADR-001: Reject stateless tokens for auditability');
  assert.deepEqual(
    pageBody.metadata.labels.map((l) => l.name).sort(),
    ['adr', 'decisionguard-decision', 'decisionguard-demo'],
  );

  assert.equal(site.createdIssues.length, 2);
  const summaries = site.createdIssues.map((i) => i.body.fields.summary);
  assert.ok(summaries.some((s) => /rotate opaque/i.test(s)), 'aligned issue created');
  assert.ok(summaries.some((s) => /stateless JWT/i.test(s)), 'contradicting issue created');
  for (const i of site.createdIssues) {
    assert.deepEqual(i.body.fields.labels, ['decisionguard-demo']);
    assert.equal(i.body.fields.project.key, 'ENG');
    assert.equal(i.body.fields.issuetype.name, 'Task');
  }

  // Remote link only for the contradicting issue.
  assert.equal(Object.keys(site.createdRemoteLinks).length, 1);
  const linkedKey = Object.keys(site.createdRemoteLinks)[0];
  assert.ok(/stateless JWT/i.test(site.issues[linkedKey].fields.summary));
  assert.equal(out.contradictingIssue, linkedKey);
  assert.equal(out.issueKeys.length, 2);
  assert.ok(out.pageUrl.includes('/pages/'), 'page url returned');
});

test('second consecutive run is fully idempotent (reused:true, zero writes)', async () => {
  await seedDemoContext(CTX);
  const pagesAfterFirst = site.createdPages.length;
  const issuesAfterFirst = site.createdIssues.length;

  const out = await seedDemoContext(CTX);
  assert.equal(out.reused, true);
  assert.equal(site.createdPages.length, pagesAfterFirst, 'no duplicate page');
  assert.equal(site.createdIssues.length, issuesAfterFirst, 'no duplicate issues');
  assert.equal(Object.keys(site.createdRemoteLinks).length, 1, 'no duplicate remote links');
});

test('pre-existing demo content short-circuits before any writes', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    pages: { 300: DEMO_PAGE() },
    issues: { 'ENG-90': ALIGNED(), 'ENG-91': CONTRADICTING() },
  });
  installMock(site);

  const out = await seedDemoContext(CTX);
  assert.equal(out.reused, true);
  assert.equal(out.pageId, '300');
  assert.deepEqual(out.issueKeys.sort(), ['ENG-90', 'ENG-91']);
  assert.equal(site.createdPages.length, 0);
  assert.equal(site.createdIssues.length, 0);
});

test('partial seed resumes: only the missing contradicting issue is created', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    pages: { 300: DEMO_PAGE() },
    issues: { 'ENG-90': ALIGNED() }, // contradicting issue absent
  });
  installMock(site);

  const out = await seedDemoContext(CTX);
  assert.equal(out.reused, false, 'partial seed is not "reused"');
  assert.equal(out.message, 'Demo context ready. Open the contradicting issue to see the Decision Ledger flag it.');
  assert.equal(site.createdIssues.length, 1, 'only the missing issue created');
  assert.ok(/stateless JWT/i.test(site.createdIssues[0].body.fields.summary));
  assert.equal(out.contradictingIssue, site.createdIssues[0].key);
  assert.ok(out.issueKeys.includes('ENG-90'), 'prior aligned issue still reported');
});

test('project selection prefers engineering project with dev issue types', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    projects: [
      { key: 'CLSD', name: 'Customer Service Desk' },
      { key: 'ENG', name: 'Engineering' },
    ],
    issueTypes: {
      CLSD: [{ name: 'Task' }],
      ENG: [{ name: 'Task' }, { name: 'Bug' }, { name: 'Story' }],
    },
  });
  installMock(site);

  const out = await seedDemoContext(CTX);
  assert.equal(site.createdIssues.length, 2);
  for (const i of site.createdIssues) {
    assert.equal(i.body.fields.project.key, 'ENG', 'dev project wins over service desk');
  }
  assert.ok(out.issueKeys.every((k) => k.startsWith('ENG-')));
});

test('falls back to service-desk project when it is the only option', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    projects: [{ key: 'CLSD', name: 'Customer Service Desk' }],
    issueTypes: { CLSD: [{ name: 'Task' }, { name: 'Bug' }] },
  });
  installMock(site);

  const out = await seedDemoContext(CTX);
  assert.equal(site.createdIssues.length, 2);
  assert.ok(site.createdIssues.every((i) => i.body.fields.project.key === 'CLSD'));
});

test('project without Task type falls back to first usable issue type', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    projects: [{ key: 'DEV', name: 'Developer Tools' }],
    issueTypes: { DEV: [{ name: 'Bug' }, { name: 'Story' }] }, // no Task
  });
  installMock(site);

  await seedDemoContext(CTX);
  assert.equal(site.createdIssues[0].body.fields.issuetype.name, 'Bug');
});

test('create failure on first project candidate retries next project', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    projects: [
      { key: 'ZZZ', name: 'Zebra Zone' }, // scores lower alphabetically? see below
      { key: 'ENG', name: 'Engineering' },
    ],
    issueTypes: {
      ZZZ: [{ name: 'Task' }, { name: 'Bug' }],
      ENG: [{ name: 'Task' }, { name: 'Bug' }, { name: 'Story' }],
    },
  });
  // Make ENG issue creation fail; ZZZ must then be tried.
  const baseJira = site.jira;
  site.jira = async (path, opts = {}) => {
    if (opts.method === 'POST' && String(path) === '/rest/api/3/issue') {
      const body = JSON.parse(opts.body ?? '{}');
      if (body.fields?.project?.key === 'ENG') return res(500, { errorMessages: ['boom'] });
    }
    return baseJira(path, opts);
  };
  installMock(site);

  const out = await seedDemoContext(CTX);
  assert.equal(site.createdIssues.length, 2);
  assert.ok(site.createdIssues.every((i) => i.body.fields.project.key === 'ZZZ'));
  assert.ok(out.issueKeys.every((k) => k.startsWith('ZZZ-')));
});

test('no visible Confluence space rejects with a clear error', async () => {
  site = makeSite({ siteUrl: 'https://site.test', spaces: [] });
  installMock(site);
  await assert.rejects(seedDemoContext(CTX), /No Confluence space visible/);
});

test('no usable Jira project rejects with a clear error', async () => {
  site = makeSite({ siteUrl: 'https://site.test', projects: [] });
  installMock(site);
  await assert.rejects(seedDemoContext(CTX), /No Jira project visible/);
});

test('Confluence page create failure surfaces status and body excerpt', async () => {
  site = makeSite({ siteUrl: 'https://site.test' });
  const base = site.confluence;
  site.confluence = async (path, opts = {}) =>
    opts.method === 'POST' ? res(403, { message: 'space restricted' }) : base(path, opts);
  installMock(site);

  await assert.rejects(seedDemoContext(CTX), /Confluence page create failed \(403\)/);
});

test('issue create failure on all candidates reports partial progress', async () => {
  site = makeSite({
    siteUrl: 'https://site.test',
    projects: [{ key: 'ENG', name: 'Engineering' }],
    issueTypes: { ENG: [{ name: 'Task' }] },
  });
  const baseJira = site.jira;
  site.jira = async (path, opts = {}) => {
    if (opts.method === 'POST' && String(path) === '/rest/api/3/issue') {
      return res(400, { errorMessages: ['no permission'] });
    }
    return baseJira(path, opts);
  };
  installMock(site);

  // Page was created but both issues failed -> seed throws with resume hint.
  await assert.rejects(seedDemoContext(CTX), /Run again to resume/);
  assert.equal(site.createdPages.length, 1, 'page creation is not rolled back');
});

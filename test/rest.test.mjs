import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installMock, makeSite, jiraIssue } from './helpers.mjs';

const { jiraGet, jiraPost, confluenceGet, confluencePost, pageIdFromUrl } =
  await import('../src/lib/rest.js');

let site;
beforeEach(() => {
  site = makeSite({ issues: { 'ENG-1': jiraIssue('ENG-1') } });
  installMock(site);
});

test('jiraGet returns parsed JSON body', async () => {
  const data = await jiraGet('/rest/api/3/issue/ENG-1?fields=summary');
  assert.equal(data.key, 'ENG-1');
});

test('jiraPost sends JSON body and returns status + parsed body', async () => {
  const out = await jiraPost('/rest/api/3/issue', {
    fields: { project: { key: 'ENG' }, issuetype: { name: 'Task' }, summary: 'hi' },
  });
  assert.equal(out.status, 201);
  assert.equal(out.body.key, 'ENG-1');
  const call = site.jiraCalls.at(-1);
  assert.equal(call.method, 'POST');
});

test('confluenceGet returns parsed JSON', async () => {
  const data = await confluenceGet('/wiki/rest/api/space?limit=25');
  assert.equal(data.results[0].key, 'ENG');
});

test('confluencePost creates a page and returns status + body', async () => {
  const out = await confluencePost('/wiki/rest/api/content', {
    type: 'page',
    title: 'New Page',
    space: { key: 'ENG' },
  });
  assert.equal(out.status, 200);
  assert.ok(out.body.id, 'created page id returned');
});

test('post helpers tolerate non-JSON error bodies', async () => {
  site.jira = async () => ({
    ok: false,
    status: 400,
    json: async () => { throw new Error('not json'); },
    text: async () => 'bad request',
  });
  installMock({ ...site });
  const out = await jiraPost('/rest/api/3/issue', {});
  assert.equal(out.status, 400);
  assert.equal(out.body, null, 'safeJson yields null on unparseable body');
});

test('pageIdFromUrl extracts numeric page id from Confluence URLs', () => {
  assert.equal(
    pageIdFromUrl('https://site.atlassian.net/wiki/spaces/ENG/pages/3244036/ADR-001'),
    '3244036',
  );
  assert.equal(pageIdFromUrl('https://site.atlassian.net/wiki/pages/42'), '42');
  assert.equal(pageIdFromUrl('https://site.atlassian.net/browse/ENG-1'), null);
  assert.equal(pageIdFromUrl(''), null);
  assert.equal(pageIdFromUrl(null), null);
  assert.equal(pageIdFromUrl(undefined), null);
});

import './helpers.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hasContext,
  twgProbe,
  enrichPage,
  enrichIssue,
} from '../src/lib/twg.js';

test('hasContext: requires both non-empty cloudId and localId', () => {
  assert.equal(hasContext({}), false);
  assert.equal(hasContext({ cloudId: '123' }), false);
  assert.equal(hasContext({ localId: '456' }), false);
  assert.equal(hasContext({ cloudId: '', localId: '456' }), false);
  assert.equal(hasContext({ cloudId: '123', localId: null }), false);
  assert.equal(hasContext({ siteUrl: 'https://test', accountId: 'acct' }), false);
  assert.equal(hasContext({ cloudId: '123', localId: '456' }), true);
  assert.equal(hasContext({ cloudId: '0', localId: '0' }), true);
});

test('twgProbe: skips cleanly without context or samplePageId', async () => {
  const noCtx = await twgProbe({}, 'page-123');
  assert.equal(noCtx.status, 'skipped');
  assert.match(noCtx.detail, /cloudId\/localId/);

  const noPage = await twgProbe({ cloudId: 'c1', localId: 'l1' }, null);
  assert.equal(noPage.status, 'skipped');
  assert.match(noPage.detail, /sample page/);

  const emptyPage = await twgProbe({ cloudId: 'c1', localId: 'l1' }, '');
  assert.equal(emptyPage.status, 'skipped');
});

test('enrichPage: skips cleanly without context or pageId', async () => {
  const noCtx = await enrichPage({}, 'page-123');
  assert.equal(noCtx.status, 'skipped');
  assert.deepEqual(noCtx.owners, []);
  assert.deepEqual(noCtx.contributors, []);

  const noPage = await enrichPage({ cloudId: 'c1', localId: 'l1' }, '');
  assert.equal(noPage.status, 'skipped');
});

test('enrichIssue: skips cleanly without context or issueId', async () => {
  const noCtx = await enrichIssue({}, 'issue-123');
  assert.equal(noCtx.status, 'skipped');
  assert.deepEqual(noCtx.pullRequests, []);
  assert.deepEqual(noCtx.goals, []);

  const noIssue = await enrichIssue({ cloudId: 'c1', localId: 'l1' }, null);
  assert.equal(noIssue.status, 'skipped');
});

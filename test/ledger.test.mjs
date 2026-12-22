import './helpers.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  tokenize,
  adfToText,
  storageToText,
  decisionTerms,
  termOverlap,
  relationFor,
} from '../src/lib/ledger.js';

// Mirrors the seeded demo content in src/lib/seed.js. If the ADR body or the
// demo issue text changes, update both sides — this test is the contract that
// makes the seeded contradicting issue flag red.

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

const CONTRADICTING_ISSUE_TEXT =
  'Auth: switch service tokens to stateless JWTs for performance ' +
  'Proposal: replace session tokens with self-contained stateless JWT tokens ' +
  'to cut auth latency. Note this relates to ADR-001 which rejected stateless ' +
  'tokens for auditability.';

const ALIGNED_ISSUE_TEXT =
  'Auth: rotate opaque server-side sessions per ADR-001 ' +
  'Implements the accepted decision: server-side sessions with revocable ' +
  'metadata.';

const terms = decisionTerms(storageToText(ADR_BODY));

test('decisionTerms extracts rejected and accepted sections from ADR storage XHTML', () => {
  assert.ok(terms.rejected.length > 5, 'rejected terms extracted');
  assert.ok(terms.accepted.length > 5, 'accepted terms extracted');
  assert.ok(terms.rejected.includes('stateless'), 'rejected mentions stateless');
  assert.ok(terms.accepted.includes('sessions'), 'accepted mentions sessions');
});

test('contradicting issue text overlaps rejected-approach terms', () => {
  const hits = termOverlap(terms.rejected, tokenize(CONTRADICTING_ISSUE_TEXT));
  assert.ok(hits.length > 0, `expected rejected-term hits, got ${hits}`);
});

test('aligned issue text overlaps accepted-decision terms and not rejected', () => {
  const issueTokens = tokenize(ALIGNED_ISSUE_TEXT);
  const rejectedHits = termOverlap(terms.rejected, issueTokens);
  const acceptedHits = termOverlap(terms.accepted, issueTokens);
  assert.equal(rejectedHits.length, 0, `unexpected rejected hits: ${rejectedHits}`);
  assert.ok(acceptedHits.length > 0, `expected accepted-term hits, got ${acceptedHits}`);
});

test('proposed change "stateless JWT tokens" contradicts the ADR', () => {
  const hits = termOverlap(terms.rejected, tokenize('use stateless JWT tokens for service auth'));
  assert.ok(hits.includes('stateless') && hits.includes('tokens'), `hits: ${hits}`);
});

test('proposed change "opaque server-side sessions" supports the ADR', () => {
  const issueTokens = tokenize('rotate opaque server-side sessions with revocable metadata');
  const rejectedHits = termOverlap(terms.rejected, issueTokens);
  const acceptedHits = termOverlap(terms.accepted, issueTokens);
  assert.equal(rejectedHits.length, 0);
  assert.ok(acceptedHits.length > 0);
});

// --- relationFor: the deterministic verdict shared by issue + proposed paths -

test('relationFor: rejected hits must strictly outnumber accepted hits', () => {
  assert.equal(relationFor(['a', 'b'], ['c']), 'contradicts');
  assert.equal(relationFor(['a'], ['b']), 'supports');
  assert.equal(relationFor(['a', 'b'], ['c', 'd']), 'supports');
  assert.equal(relationFor(['a', 'b', 'c'], ['d', 'e']), 'contradicts');
});

test('relationFor: accepted hits or an explicit link yield supports', () => {
  assert.equal(relationFor([], ['a']), 'supports');
  assert.equal(relationFor([], [], true), 'supports');
  assert.equal(relationFor(['a'], ['b', 'c'], true), 'supports');
});

test('relationFor: no signal yields touches', () => {
  assert.equal(relationFor([], []), 'touches');
  assert.equal(relationFor([], [], false), 'touches');
});

// --- decisionTerms edge cases ----------------------------------------------

test('decisionTerms: section marker at position 0 still yields terms', () => {
  const t = decisionTerms('Rejected approaches: never use stateless tokens anywhere');
  assert.ok(t.rejected.length > 0, `expected rejected terms, got ${t.rejected}`);
  assert.ok(t.rejected.includes('stateless'));
});

test('decisionTerms: rejected section bounded by next heading', () => {
  const t = decisionTerms(
    'Context: intro words here. Rejected approaches: avoid frobnicate widgets. ' +
      'Accepted decision: use quux bazaar. Consequences: notes.',
  );
  assert.ok(t.rejected.includes('avoid'), `rejected: ${t.rejected}`);
  assert.ok(!t.rejected.includes('quux'), 'accepted terms must not leak into rejected');
  assert.ok(t.accepted.includes('quux'), `accepted: ${t.accepted}`);
});

test('decisionTerms: body without section markers returns empty term lists', () => {
  const t = decisionTerms('Just some prose about caching and latency budgets.');
  assert.deepEqual(t.rejected, []);
  assert.deepEqual(t.accepted, []);
});

// --- tokenize / storageToText / adfToText / termOverlap ---------------------

test('tokenize drops short words, stopwords, and splits on punctuation', () => {
  const out = tokenize('The quick-brown fox jumps over the lazy dog');
  assert.ok(out.includes('quick'));
  assert.ok(out.includes('brown'));
  assert.ok(!out.includes('the'), 'stopword removed');
  assert.ok(!out.includes('fox'), '3-letter word dropped');
  assert.equal(tokenize(null).length, 0);
  assert.equal(tokenize('').length, 0);
});

test('storageToText strips tags and decodes basic entities', () => {
  assert.equal(storageToText('<p>Hello&nbsp;<b>world</b> &amp; friends</p>'), 'Hello world & friends');
  assert.equal(storageToText(null), '');
  assert.equal(storageToText(undefined), '');
});

test('adfToText extracts text nodes from nested ADF documents', () => {
  const doc = {
    type: 'doc',
    content: [
      { type: 'paragraph', content: [{ type: 'text', text: 'Hello ' }] },
      {
        type: 'bulletList',
        content: [
          { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'world' }] }] },
        ],
      },
    ],
  };
  assert.equal(adfToText(doc), 'Hello  world');
  assert.equal(adfToText('plain string'), 'plain string');
  assert.equal(adfToText(null), '');
});

test('termOverlap dedupes and preserves term order', () => {
  const hits = termOverlap(['alpha', 'beta', 'alpha', 'gamma'], ['beta', 'alpha', 'zzz']);
  assert.deepEqual(hits, ['alpha', 'beta']);
});

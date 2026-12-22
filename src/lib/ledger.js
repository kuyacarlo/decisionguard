import { jiraGet, confluenceGet, pageIdFromUrl, route } from './rest.js';
import { enrichPage, enrichIssue, twgProbe, hasContext } from './twg.js';

// DecisionGuard core: build the Decision Ledger for a Jira issue.
// Data path: Jira/Confluence REST first (always works), TWG enrichment layered
// on top when cloudId/localId context is available. Every claim carries a
// SourceRef; deterministic relation rules only — the LLM never decides facts.

const DECISION_LABEL = 'decisionguard-decision';
const MAX_CANDIDATE_PAGES = 12;

const STOPWORDS = new Set(
  ('the a an and or of to in for on with by is are was were be been it its this that these those ' +
    'we our you your they their i he she as at from not no do does did have has had will would can ' +
    'could should may might must shall into over under between about all any both each few more most ' +
    'other some such only own same so than too very just also ' +
    // Section-heading noise: these words appear in ADR scaffolding on both
    // sides of the decision and would create false term overlaps.
    'accepted decision decisions context consequence consequences approach approaches rejected').split(' '),
);

export function tokenize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
}

// Pull plain text out of Jira ADF or plain-string descriptions.
export function adfToText(node) {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(adfToText).join(' ');
  if (node.type === 'text') return node.text ?? '';
  return adfToText(node.content ?? '');
}

// Pull plain text out of Confluence storage-format XHTML (very small parser:
// strip tags, keep inner text of <p>/<li>/<h*>).
export function storageToText(xhtml) {
  if (!xhtml) return '';
  return xhtml
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

// Extract the "rejected"/"do not" and "accepted" decision terms from a page's
// storage body. Seeded and hand-written ADRs use these headings; real pages
// degrade gracefully to whole-body matching.
export function decisionTerms(bodyText) {
  const lower = bodyText.toLowerCase();
  const grab = (markers) => {
    for (const m of markers) {
      const idx = lower.indexOf(m);
      if (idx === -1) continue;
      // Section text starts AFTER the marker (stripping the heading word itself)
      // and runs to the next known section heading or ~1200 chars.
      const rest = bodyText.slice(idx + m.length, idx + m.length + 1200);
      const end = rest.search(/rejected approaches|accepted decision|consequences/i);
      return tokenize(end === -1 ? rest : rest.slice(0, end));
    }
    return [];
  };
  return {
    rejected: [...new Set(grab(['rejected approaches', 'rejected:', 'do not use', 'do not adopt', 'anti-patterns']))],
    accepted: [...new Set(grab(['accepted decision', 'decision:', 'decision', 'we will', 'we decided']))],
  };
}

export function termOverlap(terms, corpusTokens) {
  const corpus = new Set(corpusTokens);
  return [...new Set(terms.filter((t) => corpus.has(t)))];
}

// Deterministic relation rule shared by the issue-level and proposed-change
// evaluations. Rejected-term hits only win when they OUTNUMBER accepted-term
// hits — an issue that says "we rejected stateless tokens, we use sessions"
// mentions both sides and must not flag.
export function relationFor(rejectedHits, acceptedHits, linked = false) {
  if (rejectedHits.length > 0 && rejectedHits.length > acceptedHits.length) {
    return 'contradicts';
  }
  if (acceptedHits.length > 0 || linked) return 'supports';
  return 'touches';
}

async function fetchIssue(issueKey) {
  const data = await jiraGet(
    route`/rest/api/3/issue/${issueKey}?fields=summary,status,issuetype,labels,description,issuelinks,reporter,assignee,created,updated,project`,
  );
  const f = data.fields ?? {};
  return {
    key: data.key,
    id: data.id,
    summary: f.summary ?? '',
    status: f.status?.name ?? 'Unknown',
    type: f.issuetype?.name ?? 'Issue',
    labels: f.labels ?? [],
    description: adfToText(f.description),
    reporter: f.reporter?.displayName ?? f.reporter?.accountId ?? null,
    assignee: f.assignee?.displayName ?? f.assignee?.accountId ?? null,
    projectKey: f.project?.key ?? '',
    created: f.created ?? null,
    updated: f.updated ?? null,
    issueLinks: f.issuelinks ?? [],
  };
}

async function remoteLinkPageIds(issueKey) {
  try {
    const links = await jiraGet(route`/rest/api/3/issue/${issueKey}/remotelink`);
    return (Array.isArray(links) ? links : [])
      .map((l) => pageIdFromUrl(l?.object?.url ?? l?.url ?? ''))
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function confluenceSearch(cql, limit = 10) {
  // v2 CQL search first (v1 content search is gone/410 on current Confluence);
  // fall back to v1 when v2 yields nothing.
  try {
    const v2 = await confluenceGet(route`/wiki/api/v2/pages/search?cql=${cql}&limit=${limit}`);
    const results = v2.results ?? [];
    if (results.length) return results;
  } catch { /* fall through to v1 */ }
  const data = await confluenceGet(
    route`/wiki/rest/api/content/search?cql=${cql}&limit=${String(limit)}&expand=version,metadata.labels`,
  );
  return data.results ?? [];
}

async function fetchPage(pageId) {
  // v2 page fetch (body-format=storage), normalized to the v1 shape callers
  // expect; fall back to v1 content expand when v2 has no such page.
  const v2 = await confluenceGet(route`/wiki/api/v2/pages/${pageId}?body-format=storage`);
  if (v2?.id) {
    let labels = [];
    try {
      const l = await confluenceGet(route`/wiki/api/v2/pages/${pageId}/labels`);
      labels = (l.results ?? []).map((x) => x.name).filter(Boolean);
    } catch { /* labels are best-effort; title rules still apply */ }
    return {
      id: String(v2.id),
      title: v2.title ?? '',
      space: { key: v2.space?.key ?? '' },
      body: { storage: { value: v2.body?.storage?.value ?? '' } },
      version: {
        when: v2.version?.when ?? v2.version?.createdAt ?? null,
        by: v2.version?.author ?? v2.version?.by ?? null,
      },
      metadata: { labels: { results: labels.map((name) => ({ name })) } },
      _links: { webui: v2._links?.webui ?? `/pages/${v2.id}` },
    };
  }
  const data = await confluenceGet(
    route`/wiki/rest/api/content/${pageId}?expand=body.storage,version,metadata.labels,space`,
  );
  return data;
}

function isDecisionPage(page) {
  const labels = page?.metadata?.labels?.results?.map((l) => l.name) ?? [];
  const title = page?.title ?? '';
  return (
    labels.includes(DECISION_LABEL) ||
    labels.includes('adr') ||
    /^(ADR|Decision|Decision record)\b/i.test(title) ||
    /\bADR[- ]?\d+/i.test(title)
  );
}

async function candidatePages(issue, remoteIds = new Set()) {
  const byId = new Map();
  const add = (p) => p?.id && byId.set(String(p.id), p);

  // Pages remote-linked from this issue are candidates even when search
  // indexes lag or CQL returns nothing.
  for (const id of remoteIds) add({ id });

  // Pages that mention this issue key anywhere in the body.
  try {
    for (const p of await confluenceSearch(`type=page AND text ~ "${issue.key}"`, 10)) add(p);
  } catch {
    /* search may be unavailable; continue with other paths */
  }

  // Pages explicitly marked as decisions (our label + common ADR titles).
  try {
    const cql =
      `type=page AND (label = "${DECISION_LABEL}" OR label = "adr" ` +
      `OR title ~ "ADR" OR title ~ "Decision record")`;
    for (const p of await confluenceSearch(cql, MAX_CANDIDATE_PAGES)) add(p);
  } catch {
    /* ignore */
  }
  return [...byId.values()].slice(0, MAX_CANDIDATE_PAGES);
}

// Build one LedgerEntry per decision page. Relation is deterministic:
//   contradicts  - issue text overlaps the page's rejected-approach terms
//   supports     - issue text overlaps accepted-decision terms (and no conflict)
//   touches      - otherwise (mention or remote link only)
// When opts.proposedText is supplied (check_decision_conflict path), each entry
// also carries `proposed`: the same deterministic relation computed against the
// proposed change's tokens instead of the issue's.
async function buildEntries(issue, siteUrl, ctx, opts = {}) {
  const remoteIds = new Set(await remoteLinkPageIds(issue.key));
  const candidates = await candidatePages(issue, remoteIds);
  const issueTokens = tokenize(`${issue.summary} ${issue.description}`);
  const proposedTokens = tokenize(opts.proposedText ?? '');
  const entries = [];

  for (const stub of candidates) {
    let page;
    try {
      page = await fetchPage(stub.id);
    } catch {
      continue; // permission-denied or deleted page: skip, don't fabricate
    }
    if (!isDecisionPage(page)) continue;

    const bodyText = storageToText(page.body?.storage?.value ?? '');
    const terms = decisionTerms(bodyText);
    const rejectedHits = termOverlap(terms.rejected, issueTokens);
    const acceptedHits = termOverlap(terms.accepted, issueTokens);
    const mentionsIssue = bodyText.toLowerCase().includes(issue.key.toLowerCase());
    const linked = remoteIds.has(String(page.id));

    const relation = relationFor(rejectedHits, acceptedHits, linked);

    // A page only earns an entry if it is actually connected to this issue.
    if (relation === 'touches' && !mentionsIssue && !linked) continue;

    // Same deterministic rules, scored against the proposed change text.
    let proposed = null;
    if (proposedTokens.length > 0) {
      const pRejected = termOverlap(terms.rejected, proposedTokens);
      const pAccepted = termOverlap(terms.accepted, proposedTokens);
      proposed = {
        relation: relationFor(pRejected, pAccepted),
        matchedRejected: pRejected.slice(0, 6),
        matchedAccepted: pAccepted.slice(0, 6),
      };
    }

    const owner = page.version?.by;
    const twg = ctx ? await enrichPage(ctx, page.id) : { owners: [], contributors: [], status: 'skipped' };

    entries.push({
      decision: {
        id: page.id,
        kind: 'adr',
        ref: page.id,
        title: page.title,
        ownerAccountId: owner?.accountId ?? null,
        ownerName: owner?.displayName ?? null,
        twgOwners: twg.owners,
        updatedAt: page.version?.when ?? null,
        url: `${siteUrl}/wiki${page._links?.webui ?? ''}`,
        labels: page.metadata?.labels?.results?.map((l) => l.name) ?? [],
      },
      relation,
      evidence: [
        {
          type: 'confluence-page',
          id: page.id,
          title: page.title,
          url: `${siteUrl}/wiki${page._links?.webui ?? ''}`,
          excerpt:
            rejectedHits.length > 0
              ? `Rejected-approach terms matched issue text: ${rejectedHits.slice(0, 6).join(', ')}`
              : mentionsIssue
                ? `Page body references ${issue.key}`
                : 'Issue links to this decision page',
        },
        {
          type: 'jira-issue',
          id: issue.id,
          title: `${issue.key}: ${issue.summary}`,
          url: `${siteUrl}/browse/${issue.key}`,
        },
      ],
      confidence: relation === 'contradicts' ? 'high' : 'medium',
      twgStatus: twg.status,
      proposed,
    });
  }

  // Sort: contradictions first, then supports, then touches.
  const rank = { contradicts: 0, supports: 1, touches: 2 };
  entries.sort((a, b) => rank[a.relation] - rank[b.relation]);
  return entries;
}

export async function getDecisionLedger(issueKey, ctx = {}, opts = {}) {
  const siteUrl = ctx.siteUrl ?? '';
  const issue = await fetchIssue(issueKey);
  const [entries, issueEdges] = await Promise.all([
    buildEntries(issue, siteUrl, hasContext(ctx) ? ctx : null, opts),
    hasContext(ctx) ? enrichIssue(ctx, issue.id) : Promise.resolve({ status: 'skipped' }),
  ]);
  const twg = hasContext(ctx)
    ? await twgProbe(ctx, entries[0]?.decision?.id ?? null)
    : { status: 'skipped', detail: 'no cloudId/localId in context' };

  return {
    issue: {
      key: issue.key,
      id: issue.id,
      summary: issue.summary,
      status: issue.status,
      type: issue.type,
      labels: issue.labels,
      url: `${siteUrl}/browse/${issue.key}`,
      reporter: issue.reporter,
      projectKey: issue.projectKey,
    },
    entries,
    twg: { ...twg, issueEdges },
    generatedAt: new Date().toISOString(),
  };
}

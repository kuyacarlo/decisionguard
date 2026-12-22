import api from '@forge/api';

// Teamwork Graph access layer. TWG is an accelerator, never a dependency:
// every function here reports a status and callers fall back to REST.
//
// Verified live on the demo site (2026-12-07, session-cookie probe of
// /gateway/api/graphql/twg — same gateway Forge calls):
// - operationName is REQUIRED, shaped `[company]_[operation]` (company >= 3,
//   operation >= 4 chars) and must equal the operation name inside the query
//   document, or the gateway answers "Unknown operation".
// - X-Query-Context header must carry a site ARI: ari:cloud:jira::site/{cloudId}.
// - Entity ARIs embed cloudId in the product segment:
//     page:  ari:cloud:confluence:{cloudId}:page/{pageId}
//     issue: ari:cloud:jira:{cloudId}:issue/{issueId}
// - AtlassianUser fields: accountId, name (displayName does NOT exist).
// - ExternalPullRequest fields: id, title, url, status (scalar).
// - AtlassianGoal fields: name, description.
// - Missing scopes return EMPTY results silently -> we surface twg.status.
// - GraphQL can return HTTP 200 with an `errors` array -> always check both.

const twg = api.asUser().requestTeamworkGraph;
const OP_PREFIX = 'decisionguard_';

function siteContextAri(ctx) {
  return `ari:cloud:jira::site/${ctx.cloudId}`;
}

async function gql(ctx, opName, query, variables) {
  const operationName = `${OP_PREFIX}${opName}`;
  // Queries are authored as `query OP(...)`; rename the document operation to
  // the required company_operation name before sending.
  const text = query.replace('query OP', `query ${operationName}`);
  let res;
  try {
    res = await twg(text, variables, operationName, undefined, {
      'X-Query-Context': siteContextAri(ctx),
    });
  } catch (err) {
    return { status: 'error', detail: `request failed: ${err?.message ?? err}` };
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { status: 'error', detail: `HTTP ${res.status}`, errors: body?.errors };
  }
  if (body?.errors?.length) {
    return { status: 'error', detail: body.errors[0]?.message ?? 'graphql error', errors: body.errors };
  }
  return { status: 'ok', data: body?.data ?? {} };
}

// ARI helpers. cloudId/localId come from the UI Kit view context; without
// them TWG calls are skipped rather than guessed.
export function hasContext(ctx) {
  return Boolean(ctx?.cloudId && ctx?.localId);
}

function pageAri(ctx, pageId) {
  return `ari:cloud:confluence:${ctx.cloudId}:page/${pageId}`;
}

function issueAri(ctx, issueId) {
  return `ari:cloud:jira:${ctx.cloudId}:issue/${issueId}`;
}

const PAGE_OWNERS_Q = `query OP($id: ID!) {
  confluencePageOwners(id: $id, first: 5) {
    edges { node { ... on AtlassianUser { accountId name } } }
  }
}`;

const PAGE_CONTRIBUTORS_Q = `query OP($id: ID!) {
  confluencePageContributors(id: $id, first: 5) {
    edges { node { ... on AtlassianUser { accountId name } } }
  }
}`;

// Probe used by the TWG checkpoint: proves scopes + ARI shape end to end on
// the real site. Returns a plain status object, never throws.
export async function twgProbe(ctx, samplePageId) {
  if (!hasContext(ctx)) return { status: 'skipped', detail: 'no cloudId/localId in context' };
  if (!samplePageId) return { status: 'skipped', detail: 'no sample page to query' };
  const r = await gql(ctx, 'probepageowners', PAGE_OWNERS_Q, { id: pageAri(ctx, samplePageId) });
  if (r.status !== 'ok') return { status: r.status, detail: r.detail };
  const edges = r.data?.confluencePageOwners?.edges ?? [];
  return { status: edges.length ? 'ok' : 'empty', detail: `${edges.length} owner edges`, edges };
}

// Enrich a decision page with owners + recent contributors via TWG.
// Returns { owners: [], contributors: [] } plus per-query status for debug.
export async function enrichPage(ctx, pageId) {
  const out = { owners: [], contributors: [], status: 'skipped' };
  if (!hasContext(ctx) || !pageId) return out;
  const ari = pageAri(ctx, pageId);
  const [owners, contribs] = await Promise.all([
    gql(ctx, 'pageowners', PAGE_OWNERS_Q, { id: ari }),
    gql(ctx, 'pagecontributors', PAGE_CONTRIBUTORS_Q, { id: ari }),
  ]);
  const collect = (r) =>
    (Object.values(r.data ?? {})[0]?.edges ?? []).map((e) => e.node).filter(Boolean);
  out.owners = owners.status === 'ok' ? collect(owners) : [];
  out.contributors = contribs.status === 'ok' ? collect(contribs) : [];
  out.status = owners.status === 'error' || contribs.status === 'error' ? 'error' : 'ok';
  if (out.status === 'error') {
    out.detail = owners.detail ?? contribs.detail;
  }
  return out;
}

// Issue-side edges we can actually reach with curated queries today.
// NOTE (spike finding): no curated query exposes issue<->Confluence-page
// links, so linking stays on the REST path; TWG enriches people/context.
export async function enrichIssue(ctx, issueId) {
  const out = { pullRequests: [], goals: [], status: 'skipped' };
  if (!hasContext(ctx) || !issueId) return out;
  const ari = issueAri(ctx, issueId);
  const prQ = gql(
    ctx,
    'issueprs',
    `query OP($id: ID!) {
       jiraWorkItemLinkedExternalPullRequests(id: $id, first: 10) {
         edges { node { ... on ExternalPullRequest { id title url status } } }
       }
     }`,
    { id: ari },
  );
  const goalQ = gql(
    ctx,
    'issuegoals',
    `query OP($id: ID!) {
       jiraWorkItemGoals(id: $id, first: 10) {
         edges { node { ... on AtlassianGoal { name description } } }
       }
     }`,
    { id: ari },
  );
  const [prs, goals] = await Promise.all([prQ, goalQ]);
  const edgesOf = (r) => (Object.values(r.data ?? {})[0]?.edges ?? []).map((e) => e.node).filter(Boolean);
  out.pullRequests = prs.status === 'ok' ? edgesOf(prs) : [];
  out.goals = goals.status === 'ok' ? edgesOf(goals) : [];
  out.status = prs.status === 'error' || goals.status === 'error' ? 'error' : 'ok';
  if (out.status === 'error') out.detail = prs.detail ?? goals.detail;
  return out;
}

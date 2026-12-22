import { jiraGet, jiraPost, confluenceGet, confluencePost, route } from './rest.js';

// "Seed Demo Context" — P0. Creates, on the current site:
//   1 Confluence decision page (ADR: reject stateless tokens)
//   2 Jira issues: one aligned, one contradicting (remote-linked to the page)
// Idempotent: everything carries the `decisionguard-demo` label; a second run
// returns the existing objects instead of duplicating them.
// Runs asUser() — the seeding user needs Jira create + Confluence write perms.

const DEMO_LABEL = 'decisionguard-demo';
const DECISION_LABEL = 'decisionguard-decision';

// Pick the space/page home: prefer engineering-ish spaces, else the first
// visible one. Keeps the ADR out of e.g. "Legal" on sites with many spaces.
const SPACE_PREFERENCE = /eng|dev|tech|platform|product|r&d|core/i;

async function candidateSpaces() {
  // Probe endpoint shapes (requestConfluence base differs by API version
  // across Forge runtimes); first non-empty list wins.
  const probes = [
    ['v2wiki', () => confluenceGet(route`/wiki/api/v2/spaces?limit=25`)],
    ['v1wiki', () => confluenceGet(route`/wiki/rest/api/space?limit=25`)],
    ['v2', () => confluenceGet(route`/api/v2/spaces?limit=25`)],
    ['v1', () => confluenceGet(route`/rest/api/space?limit=25`)],
  ];
  let spaces = [];
  const errs = [];
  for (const [name, probe] of probes) {
    try {
      const data = await probe();
      const found = data.results ?? data.data ?? [];
      errs.push(`${name}:${found.length}`);
      if (found.length) { spaces = found; break; }
    } catch (e) { errs.push(`${name}:${e.message}`); }
  }
  if (!spaces.length) throw new Error(`No Confluence space visible to this user (${errs.join('; ')})`);
  const scored = spaces
    .map((s) => ({
      key: s.key,
      id: s.id,
      score: SPACE_PREFERENCE.test(`${s.key} ${s.name ?? ''}`) ? 1 : 0,
    }))
    .sort((a, b) => b.score - a.score);
  return scored;
}

async function firstSpace() {
  return (await candidateSpaces())[0];
}

// Projects that can host demo issues, best first: Jira Software projects
// (issuePanel renders on the classic issue view) beat service projects;
// within a type, a Task plus dev-flavored types beat a bare Task.
const PROJECT_PREFERENCE = /eng|dev|tech|platform|product|core|software/i;
const DEV_TYPES = /bug|story|new feature|task/i;

async function candidateProjects() {
  const data = await jiraGet(route`/rest/api/3/project/search?maxResults=50&orderBy=key`);
  const projects = data.values ?? data ?? [];
  if (!Array.isArray(projects) || !projects.length) {
    throw new Error('No Jira project visible to this user');
  }
  const scored = [];
  for (const p of projects) {
    if (!p?.key) continue;
    let types = [];
    try {
      const meta = await jiraGet(route`/rest/api/3/issue/createmeta/${p.key}/issuetypes`);
      types = (meta.issueTypes ?? meta.values ?? []).map((t) => t.name ?? '');
    } catch {
      continue; // project not creatable for this user
    }
    const hasTask = types.some((n) => /^task$/i.test(n));
    const devScore = types.filter((n) => DEV_TYPES.test(n) && !/sub-?task/i.test(n)).length;
    const prefScore = PROJECT_PREFERENCE.test(`${p.key} ${p.name ?? ''}`) ? 1 : 0;
    const typeScore = p.projectTypeKey === 'software' ? 10 : p.projectTypeKey === 'service_desk' ? -10 : 0;
    if (!hasTask && devScore === 0) continue;
    scored.push({
      key: p.key,
      projectTypeKey: p.projectTypeKey ?? null,
      score: typeScore + (hasTask ? 2 : 0) + devScore + prefScore,
      hasTask,
    });
  }
  scored.sort((a, b) => b.score - a.score || a.key.localeCompare(b.key));
  if (!scored.length) throw new Error('No Jira project with a usable issue type');
  return scored;
}

async function taskIssueType(projectKey) {
  try {
    const meta = await jiraGet(route`/rest/api/3/issue/createmeta/${projectKey}/issuetypes`);
    const types = meta.issueTypes ?? meta.values ?? [];
    const task = types.find((t) => /^task$/i.test(t.name)) ??
      types.find((t) => /task/i.test(t.name)) ??
      types.find((t) => !/epic|sub-?task/i.test(t.name)) ??
      types[0];
    if (!task) throw new Error('no usable issue type');
    return task.name;
  } catch (err) {
    throw new Error(`Could not resolve issue type for ${projectKey}: ${err.message}`);
  }
}

const ADR_TITLE = 'ADR-001: Reject stateless tokens for auditability';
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

async function findExistingDemo() {
  // Returns { pageId, issueKeys } if a previous seed ran, else nulls.
  const out = { pageId: null, issues: [] };
  try {
    const cql = `type=page AND label = "${DEMO_LABEL}"`;
    const search = await confluenceGet(route`/wiki/rest/api/content/search?cql=${cql}&limit=1`);
    out.pageId = search.results?.[0]?.id ?? null;
  } catch {
    /* no confluence access */
  }
  try {
    const res = await jiraPost(route`/rest/api/3/search/jql`, {
      jql: `labels = "${DEMO_LABEL}"`,
      maxResults: 10,
      fields: ['summary'],
    });
    if (res.status === 200 && Array.isArray(res.body?.issues)) {
      out.issues = res.body.issues.map((i) => ({
        key: i.key,
        summary: i.fields?.summary ?? '',
      }));
    }
  } catch {
    /* fall through */
  }
  if (!out.pageId && out.issues.length === 0) return null;
  return out;
}

async function createDecisionPage(space) {
  const spaceKey = typeof space === 'string' ? space : space.key;
  const spaceId = typeof space === 'string' ? null : space.id;
  // v2 create first: the v1 content POST returns 410 on current Confluence.
  let v2Note = 'no spaceId';
  if (spaceId) {
    const res = await confluencePost(route`/wiki/api/v2/pages`, {
      spaceId: String(spaceId),
      title: ADR_TITLE,
      body: { representation: 'storage', value: ADR_BODY },
    });
    if ((res.status === 200 || res.status === 201) && res.body?.id) {
      // Labels are a separate v2 call; best-effort so re-seeds stay idempotent.
      for (const name of [DEMO_LABEL, DECISION_LABEL, 'adr']) {
        try {
          await confluencePost(route`/wiki/api/v2/pages/${res.body.id}/labels`, { prefix: 'global', name });
        } catch { /* label write is best-effort */ }
      }
      return { id: res.body.id, title: ADR_TITLE, url: `/wiki/spaces/${spaceKey}/pages/${res.body.id}` };
    }
    v2Note = `v2:${res.status}:${JSON.stringify(res.body)?.slice(0, 150)}`;
    if (res.status === 400) {
      // Title already exists (an earlier seed created it but failed later):
      // look it up by title and reuse instead of recreating.
      try {
        const found = await confluenceGet(route`/wiki/api/v2/pages?title=${ADR_TITLE}`);
        const existing = (found.results ?? [])[0];
        if (existing?.id) {
          return { id: existing.id, title: ADR_TITLE, url: `/wiki/spaces/${spaceKey}/pages/${existing.id}` };
        }
      } catch { /* fall through to v1 */ }
    }
  }
  const body = {
    type: 'page',
    title: ADR_TITLE,
    space: { key: spaceKey },
    ancestors: [],
    body: { storage: { value: ADR_BODY, representation: 'storage' } },
    metadata: { labels: [{ name: DEMO_LABEL }, { name: DECISION_LABEL }, { name: 'adr' }] },
  };
  const res = await confluencePost(route`/wiki/rest/api/content`, body);
  if (res.status !== 200 && res.status !== 201) {
    throw new Error(`Confluence page create failed (${res.status}) [${v2Note}]: ${JSON.stringify(res.body)?.slice(0, 200)}`);
  }
  const id = res.body?.id;
  return {
    id,
    title: ADR_TITLE,
    url: `/wiki/spaces/${spaceKey}/pages/${id}`,
  };
}

async function createIssue(projectKey, issueType, summary, labels, description) {
  const res = await jiraPost(route`/rest/api/3/issue`, {
    fields: {
      project: { key: projectKey },
      issuetype: { name: issueType },
      summary,
      description: {
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: description }],
          },
        ],
      },
      labels,
    },
  });
  if (res.status !== 201 || !res.body?.key) {
    throw new Error(`Jira issue create failed (${res.status}): ${JSON.stringify(res.body)?.slice(0, 300)}`);
  }
  return res.body.key;
}

async function addRemoteLink(issueKey, pageId, pageTitle, siteUrl) {
  // Smart-link style remote link so the ledger's remote-link path also fires.
  const url = `${siteUrl}/wiki/spaces/*/pages/${pageId}`;
  try {
    await jiraPost(route`/rest/api/3/issue/${issueKey}/remotelink`, {
      object: {
        url,
        title: pageTitle,
      },
      relationship: 'mentioned in',
      globalId: `decisionguard:${pageId}`,
    });
  } catch {
    /* remote link is best-effort; body mention still links the page */
  }
}

const ALIGNED_SUMMARY = 'Auth: rotate opaque server-side sessions per ADR-001';
const CONTRADICTING_SUMMARY = 'Auth: switch service tokens to stateless JWTs for performance';

function issueDescriptors(pageId, spaceKey, siteUrl) {
  const pageRef = `${siteUrl}/wiki/spaces/${spaceKey}/pages/${pageId}`;
  return [
    {
      kind: 'aligned',
      summary: ALIGNED_SUMMARY,
      description:
        `Implements the accepted decision in "${ADR_TITLE}" (page ${pageId}): ` +
        `server-side sessions with revocable metadata. See ${pageRef}`,
    },
    {
      kind: 'contradicting',
      summary: CONTRADICTING_SUMMARY,
      description:
        `Proposal: replace session tokens with self-contained stateless JWT tokens ` +
        `to cut auth latency. Note this relates to "${ADR_TITLE}" ` +
        `(page ${pageId}: ${pageRef}) which rejected stateless tokens for auditability.`,
    },
  ];
}

export async function seedDemoContext(ctx = {}) {
  const siteUrl = ctx.siteUrl ?? '';
  const existing = await findExistingDemo();
  const space = await firstSpace();
  const spaceKey = space.key;

  // Reuse an existing demo page when present; otherwise create it.
  let page;
  if (existing?.pageId) {
    try {
      const p = await confluenceGet(
        route`/wiki/rest/api/content/${existing.pageId}?expand=space,version`,
      );
      page = {
        id: p.id ?? existing.pageId,
        title: p.title ?? ADR_TITLE,
        spaceKey: p.space?.key ?? spaceKey,
      };
    } catch {
      page = { id: existing.pageId, title: ADR_TITLE, spaceKey };
    }
  } else {
    const created = await createDecisionPage(space);
    page = { id: created.id, title: created.title, spaceKey };
  }
  const pageUrl = `/wiki/spaces/${page.spaceKey}/pages/${page.id}`;

  // Which demo issues already exist (matched by summary, so partial seeds resume)?
  // Only reuse issues in a Jira Software project when one is available — the
  // issuePanel renders on the classic issue view, not service-project views.
  const prior = existing?.issues ?? [];
  let candidates = null;
  if (prior.length) {
    try {
      candidates = await candidateProjects();
    } catch { /* fall back to reusing whatever exists */ }
  }
  const softwareKeys = new Set(
    (candidates ?? []).filter((c) => c.projectTypeKey === 'software').map((c) => c.key),
  );
  const reusable = softwareKeys.size
    ? prior.filter((i) => softwareKeys.has(i.key.split('-')[0]))
    : prior;
  const created = {};
  for (const i of reusable) {
    if (/rotate opaque/i.test(i.summary)) created.aligned = i.key;
    if (/stateless JWT/i.test(i.summary)) created.contradicting = i.key;
  }
  let linkedContradicting = false;

  const descriptors = issueDescriptors(page.id, page.spaceKey, siteUrl);
  const needed = descriptors.filter((d) => !created[d.kind]);

  if (needed.length) {
    candidates = candidates ?? (await candidateProjects());
    let lastErr = null;
    for (const cand of candidates.slice(0, 4)) {
      if (!needed.length) break;
      let issueType;
      try {
        issueType = await taskIssueType(cand.key);
      } catch (err) {
        lastErr = err;
        continue;
      }
      for (const item of [...needed]) {
        try {
          const key = await createIssue(
            cand.key,
            issueType,
            item.summary,
            [DEMO_LABEL],
            item.description,
          );
          created[item.kind] = key;
          needed.splice(needed.indexOf(item), 1);
          if (item.kind === 'contradicting') linkedContradicting = true;
        } catch (err) {
          lastErr = err;
        }
      }
    }
    if (needed.length) {
      throw new Error(
        `Created ${Object.keys(created).length}/2 demo issues; last error: ${lastErr?.message ?? 'unknown'}. Run again to resume.`,
      );
    }
  }

  // Remote link only for a contradicting issue created this run; the page
  // mention in the description still connects issues from earlier seeds.
  if (linkedContradicting) {
    await addRemoteLink(created.contradicting, page.id, page.title, siteUrl);
  }

  const allKeys = descriptors.map((d) => created[d.kind]).filter(Boolean);
  const complete = created.aligned && created.contradicting;
  const reused = Boolean(existing?.pageId) && complete && needed.length === 0 && prior.length >= 2;

  return {
    reused,
    message: complete
      ? 'Demo context ready. Open the contradicting issue to see the Decision Ledger flag it.'
      : 'Demo context partially created; run again to finish.',
    pageId: page.id,
    pageTitle: page.title,
    pageUrl,
    issueKeys: allKeys,
    contradictingIssue: created.contradicting ?? null,
  };
}

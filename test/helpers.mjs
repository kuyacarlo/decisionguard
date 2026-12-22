// Shared test harness for DecisionGuard.
//
// Usage in a test file:
//   import { register } from 'node:module';
//   import { installMock, makeSite } from './helpers.mjs';
//   register('./forge-hooks.mjs', import.meta.url);
//   const { getDecisionLedger } = await import('../src/lib/ledger.js');
//
// register() must run before the modules under test are (dynamically) imported
// so the '@forge/api' / '@forge/resolver' redirects apply.
//
// makeSite() builds an in-memory Jira+Confluence+TWG site. All fixtures are
// plain objects in the shapes the real REST/TWG APIs return.

import { register } from 'node:module';

register('./forge-hooks.mjs', import.meta.url);

export function installMock(mock) {
  globalThis.__dgMock = mock;
}

export function res(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  };
}

// --- fixture builders -------------------------------------------------------

export function adf(text) {
  return {
    type: 'doc',
    version: 1,
    content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
  };
}

// Minimal Jira issue in /rest/api/3/issue/{key} shape.
export function jiraIssue(key, {
  id,
  summary = `${key} summary`,
  status = 'To Do',
  type = 'Task',
  labels = [],
  description = '',
  issuelinks = [],
  reporter = 'Reporter',
  assignee = 'Assignee',
  project,
  created = '2026-12-01T00:00:00.000+0000',
  updated = '2026-12-01T00:00:00.000+0000',
} = {}) {
  return {
    id: id ?? `id-${key}`,
    key,
    fields: {
      summary,
      status: { name: status },
      issuetype: { name: type },
      labels,
      description: typeof description === 'string' ? adf(description) : description,
      issuelinks,
      reporter: reporter ? { displayName: reporter, accountId: `acct-${reporter}` } : null,
      assignee: assignee ? { displayName: assignee, accountId: `acct-${assignee}` } : null,
      project: { key: project ?? key.split('-')[0] },
      created,
      updated,
    },
  };
}

// Confluence page in the expanded-content shape used by fetchPage.
export function confluencePage(id, {
  title = `Page ${id}`,
  spaceKey = 'ENG',
  body = '<p>body</p>',
  labels = [],
  versionNumber = 1,
  versionWhen = '2026-12-01T00:00:00.000Z',
  versionBy = { accountId: 'owner-1', displayName: 'Owner One' },
  webui = `/spaces/${spaceKey}/pages/${id}`,
} = {}) {
  return {
    id: String(id),
    type: 'page',
    title,
    space: { key: spaceKey },
    body: { storage: { value: body, representation: 'storage' } },
    version: { number: versionNumber, when: versionWhen, by: versionBy },
    metadata: { labels: { results: labels.map((name) => ({ name })) } },
    _links: { webui },
  };
}

// --- fake site ---------------------------------------------------------------

// TWG response descriptors (keyed by operationName WITHOUT the
// 'decisionguard_' prefix, e.g. 'pageowners', 'probepageowners', 'issueprs'):
//   { data: {...} }                    -> HTTP 200 { data }
//   { errors: [...] }                  -> HTTP 200 WITH errors array (the bug class)
//   { status: 500, body: {...} }       -> non-2xx
//   { throw: 'boom' }                  -> transport exception
//   fn(variables, headers, queryText)  -> custom, returns any descriptor above
// Absent operations get { data: {} } (empty edges).
export function makeSite({
  issues = {},
  pages = {},
  remoteLinks = {},
  spaces = [{ key: 'ENG', name: 'Engineering' }],
  projects = [{ key: 'ENG', name: 'Engineering' }],
  issueTypes = { ENG: [{ name: 'Task' }, { name: 'Bug' }, { name: 'Story' }] },
  twg = {},
  siteUrl = 'https://site.test',
} = {}) {
  const site = {
    siteUrl,
    issues: { ...issues },
    pages: { ...pages },
    remoteLinks: { ...remoteLinks },
    spaces,
    projects,
    issueTypes,
    twgOps: { ...twg },
    twgCalls: [],
    jiraCalls: [],
    confluenceCalls: [],
    createdIssues: [],
    createdPages: [],
    createdRemoteLinks: [],
    _issueSeq: {},
  };

  const notFound = () => res(404, { errorMessages: ['not found'] });

  // --- Jira ---------------------------------------------------------------
  site.jira = async (path, opts = {}) => {
    const url = String(path);
    const method = opts.method ?? 'GET';
    site.jiraCalls.push({ method, url });

    if (method === 'GET' && url.startsWith('/rest/api/3/project/search')) {
      return res(200, { values: site.projects, total: site.projects.length });
    }
    if (method === 'GET' && url.includes('/issue/createmeta/')) {
      const m = url.match(/createmeta\/([^/]+)\/issuetypes/);
      const key = decodeURIComponent(m?.[1] ?? '');
      if (!(key in site.issueTypes)) return notFound();
      return res(200, {
        issueTypes: site.issueTypes[key].map((t) => (typeof t === 'string' ? { name: t } : t)),
      });
    }
    if (method === 'GET' && url.includes('/remotelink')) {
      const m = url.match(/\/issue\/([^/?]+)\/remotelink/);
      const key = decodeURIComponent(m?.[1] ?? '');
      return res(200, site.remoteLinks[key] ?? []);
    }
    if (method === 'GET' && url.startsWith('/rest/api/3/issue/')) {
      const m = url.match(/\/issue\/([^/?]+)/);
      const key = decodeURIComponent(m?.[1] ?? '');
      const issue = site.issues[key];
      return issue ? res(200, issue) : notFound();
    }
    if (method === 'POST' && url === '/rest/api/3/search/jql') {
      let body = {};
      try { body = JSON.parse(opts.body ?? '{}'); } catch { /* keep {} */ }
      const jql = body.jql ?? '';
      const labelMatch = jql.match(/labels?\s*=\s*"([^"]+)"/);
      const wanted = labelMatch?.[1];
      const issues = Object.values(site.issues)
        .filter((i) => !wanted || (i.fields?.labels ?? []).includes(wanted))
        .map((i) => ({ key: i.key, fields: { summary: i.fields?.summary ?? '' } }));
      return res(200, { issues, total: issues.length });
    }
    if (method === 'POST' && url === '/rest/api/3/issue') {
      let body = {};
      try { body = JSON.parse(opts.body ?? '{}'); } catch { /* keep {} */ }
      const projectKey = body.fields?.project?.key ?? 'XXX';
      site._issueSeq[projectKey] = (site._issueSeq[projectKey] ?? 0) + 1;
      const key = `${projectKey}-${site._issueSeq[projectKey]}`;
      site.createdIssues.push({ key, body });
      site.issues[key] = jiraIssue(key, {
        project: projectKey,
        summary: body.fields?.summary ?? '',
        type: body.fields?.issuetype?.name ?? 'Task',
        labels: body.fields?.labels ?? [],
        description: body.fields?.description ?? '',
      });
      return res(201, { id: `id-${key}`, key, self: `https://site.test/rest/api/3/issue/${key}` });
    }
    if (method === 'POST' && url.includes('/remotelink')) {
      const m = url.match(/\/issue\/([^/?]+)\/remotelink/);
      const key = decodeURIComponent(m?.[1] ?? '');
      let body = {};
      try { body = JSON.parse(opts.body ?? '{}'); } catch { /* keep {} */ }
      (site.createdRemoteLinks[key] ??= []).push(body);
      return res(201, { id: 1 });
    }
    return notFound();
  };

  // --- Confluence ----------------------------------------------------------
  const pageMatches = (page, cql) => {
    const lower = cql.toLowerCase();
    if (!lower.includes('type=page')) return true;
    const labels = [...lower.matchAll(/label\s*=\s*"([^"]+)"/g)].map((m) => m[1]);
    const texts = [...lower.matchAll(/text\s*~\s*"([^"]+)"/g)].map((m) => m[1]);
    const titles = [...lower.matchAll(/title\s*~\s*"([^"]+)"/g)].map((m) => m[1]);
    const pageLabels = (page.metadata?.labels?.results ?? []).map((l) => l.name.toLowerCase());
    const haystack = `${page.title} ${page.body?.storage?.value ?? ''}`.toLowerCase();
    const hit = (arr, fn) => arr.length === 0 || arr.some(fn);
    return (
      hit(labels, (l) => pageLabels.includes(l)) &&
      hit(texts, (t) => haystack.includes(t)) &&
      hit(titles, (t) => (page.title ?? '').toLowerCase().includes(t))
    );
  };

  const pageSummary = (p) => ({
    id: p.id,
    type: 'page',
    title: p.title,
    space: p.space,
    _links: p._links,
    metadata: p.metadata,
    version: p.version ? { number: p.version.number } : undefined,
  });

  site.confluence = async (path) => {
    const url = String(path);
    site.confluenceCalls.push(url);

    if (url.startsWith('/wiki/rest/api/space')) {
      return res(200, { results: site.spaces, size: site.spaces.length });
    }
    if (url.startsWith('/wiki/rest/api/content/search')) {
      const cql = decodeURIComponent(url.match(/[?&]cql=([^&]*)/)?.[1] ?? '');
      const limit = Number(url.match(/[?&]limit=(\d+)/)?.[1] ?? 25);
      const results = Object.values(site.pages)
        .filter((p) => pageMatches(p, cql))
        .slice(0, limit)
        .map(pageSummary);
      return res(200, { results, size: results.length });
    }
    if (url.startsWith('/wiki/rest/api/content/')) {
      const id = url.match(/\/content\/(\d+)/)?.[1];
      const page = id ? site.pages[id] : undefined;
      return page ? res(200, page) : notFound();
    }
    if (url === '/wiki/rest/api/content' || url.startsWith('/wiki/rest/api/content?')) {
      // POST create handled below by method check — this GET branch unused.
    }
    if (url.startsWith('/wiki/rest/api/content')) {
      return notFound();
    }
    return notFound();
  };

  // Wrap confluence to handle POST (signature is (path, body) via confluencePost).
  const baseConfluence = site.confluence;
  site.confluence = async (path, opts = {}) => {
    const method = opts.method ?? 'GET';
    if (method === 'POST' && String(path).startsWith('/wiki/rest/api/content')) {
      site.confluenceCalls.push(`POST ${path}`);
      let body = {};
      try { body = JSON.parse(opts.body ?? '{}'); } catch { /* keep {} */ }
      const id = String(4000 + site.createdPages.length); // Confluence ids are numeric
      const page = confluencePage(id, {
        title: body.title ?? 'Untitled',
        spaceKey: body.space?.key ?? 'ENG',
        body: body.body?.storage?.value ?? '',
        labels: (body.metadata?.labels ?? []).map((l) => l.name),
      });
      site.createdPages.push({ id, body });
      site.pages[id] = page;
      return res(200, { id, title: page.title, _links: page._links });
    }
    return baseConfluence(path, opts);
  };

  // --- TWG -----------------------------------------------------------------
  site.twg = async (queryText, variables, operationName, _cursor, headers) => {
    const short = String(operationName ?? '').replace(/^decisionguard_/, '');
    site.twgCalls.push({ operationName, short, variables, headers, queryText });
    const spec = site.twgOps[short] ?? site.twgOps[operationName];
    let desc = spec ?? { data: {} };
    if (typeof desc === 'function') desc = desc(variables, headers, queryText);
    if (desc.throw) throw new Error(desc.throw);
    const status = desc.status ?? 200;
    const body = desc.body ?? (desc.errors ? { errors: desc.errors } : { data: desc.data ?? {} });
    return res(status, body);
  };

  return site;
}

// Response helpers for twg fixtures.
export const twgOk = (data) => ({ data });
export const twgErrors = (message = 'graphql error') => ({
  errors: [{ message, extensions: { code: 'FORBIDDEN' } }],
});
export const twgHttpError = (status = 500, message = 'boom') => ({
  status,
  body: { errors: [{ message }] },
});
export const twgThrow = (message = 'network down') => ({ throw: message });

import ResolverImport from '@forge/resolver';

// @forge/resolver is CJS: bundlers honor exports.default, plain Node gives
// module.exports. Accept either so this module also loads under `node --test`
// and in the Forge webpack bundle.
const Resolver = ResolverImport.default ?? ResolverImport;
import { getDecisionLedger } from './lib/ledger.js';
import { seedDemoContext } from './lib/seed.js';
import { jiraGet, jiraPost, route } from './lib/rest.js';

const resolver = new Resolver();

// The UI Kit frontend passes view context (cloudId, localId, siteUrl, accountId)
// so TWG calls can be attempted. REST paths never depend on it.
function ctxFrom(payload) {
  return {
    cloudId: payload?.cloudId,
    localId: payload?.localId,
    siteUrl: payload?.siteUrl,
    accountId: payload?.accountId,
  };
}

resolver.define('getDecisionLedger', async (req) => {
  const { issueKey, ...ctxBits } = req.payload ?? {};
  if (!issueKey) return { error: 'issueKey is required' };
  try {
    return await getDecisionLedger(issueKey, ctxFrom(ctxBits));
  } catch (err) {
    return { error: `Failed to load decision ledger: ${err.message}` };
  }
});

resolver.define('seedDemoContext', async (req) => {
  try {
    return await seedDemoContext(ctxFrom(req.payload ?? {}));
  } catch (err) {
    const where = err.stack?.split('\n')[1]?.trim() ?? '';
    return { error: `Seed failed: ${err.message} [${where}]` };
  }
});

// Human-approved write path. The agent's propose-review-task action only ever
// returns a draft; this resolver performs the Jira create after an explicit
// click in the panel. Nothing else writes.
resolver.define('approveReviewTask', async (req) => {
  const draft = req.payload?.draft;
  const sourceIssueKey = req.payload?.sourceIssueKey;
  if (!draft?.summary || !sourceIssueKey) {
    return { error: 'draft.summary and sourceIssueKey are required' };
  }
  try {
    // Resolve the source issue's project + a Task-like type so the review task
    // lands next to the work it reviews.
    const src = await jiraGet(
      route`/rest/api/3/issue/${sourceIssueKey}?fields=project,issuetype`,
    );
    const projectKey = src.fields?.project?.key;
    if (!projectKey) return { error: 'Could not resolve project for source issue' };

    const text =
      `${draft.description ?? ''}\n\n` +
      `Approved by a human reviewer via DecisionGuard. Source issue: ${sourceIssueKey}`;
    const paragraphs = text
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => ({
        type: 'paragraph',
        content: p.split('\n').flatMap((line, i) => [
          ...(i > 0 ? [{ type: 'hardBreak' }] : []),
          { type: 'text', text: line },
        ]),
      }));
    // Pick a creatable Task-like issue type for this project (fallback to 'Task').
    let issueTypeName = 'Task';
    try {
      const meta = await jiraGet(
        route`/rest/api/3/issue/createmeta?projectKeys=${projectKey}&expand=projects.issuetypes`,
      );
      const types = meta.projects?.[0]?.issuetypes ?? [];
      const picked =
        types.find((t) => /^task$/i.test(t.name)) ??
        types.find((t) => !t.subtask && !/epic/i.test(t.name)) ??
        types[0];
      if (picked?.name) issueTypeName = picked.name;
    } catch { /* fallback to 'Task' */ }

    const res = await jiraPost(route`/rest/api/3/issue`, {
      fields: {
        project: { key: projectKey },
        issuetype: { name: issueTypeName },
        summary: draft.summary,
        description: { type: 'doc', version: 1, content: paragraphs },
        labels: draft.labels ?? ['decisionguard-review'],
      },
    });
    if (res.status !== 201 || !res.body?.key) {
      return { error: `Task creation failed (${res.status})` };
    }
    return { created: true, issueKey: res.body.key, browseUrl: `/browse/${res.body.key}` };
  } catch (err) {
    return { error: `approveReviewTask failed: ${err.message}` };
  }
});

export const handler = resolver.getDefinitions();

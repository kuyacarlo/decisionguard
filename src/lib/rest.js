import * as forgeApi from '@forge/api';

// Single @forge/api import site (namespace form): named imports from this
// package break @forge/resolver's default interop in the Forge bundle
// ("out_namespaceObject is not a constructor" at new Resolver()).
const api = forgeApi.default ?? forgeApi;
export const route = forgeApi.route;

// Thin wrappers around the Forge product APIs. All calls run asUser() so the
// caller's own Jira/Confluence permissions filter every result.
// Callers pass route`...` templates (static prefix + segment/query params) —
// plain strings and whole-path interpolations are rejected by requireSafeUrl.

const jira = api.asUser().requestJira;
const confluence = api.asUser().requestConfluence;

async function getOrThrow(fn, url, label) {
  let res;
  try {
    res = await fn(url, { headers: { Accept: 'application/json' } });
  } catch (e) {
    throw new Error(`${label} GET ${String(url?.value ?? url)}: ${e?.message ?? String(e)}`);
  }
  if (typeof res.text !== 'function') return res.json();
  const text = await safeText(res);
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${label} GET ${String(url?.value ?? url)} -> ${res.status}: ${text.slice(0, 200)}`);
  }
}

async function safeText(res) {
  try {
    return await res.text();
  } catch {
    return '';
  }
}

export async function jiraGet(url) {
  return getOrThrow(jira, url, 'jira');
}

export async function jiraPost(url, body) {
  let res;
  try {
    res = await jira(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new Error(`jira POST ${String(url?.value ?? url)}: ${e?.message ?? String(e)}`);
  }
  return { status: res.status, body: await safeJson(res) };
}

export async function confluenceGet(url) {
  return getOrThrow(confluence, url, 'confluence');
}

export async function confluencePost(url, body) {
  let res;
  try {
    res = await confluence(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (e) {
    throw new Error(`confluence POST ${String(url?.value ?? url)}: ${e?.message ?? String(e)}`);
  }
  return { status: res.status, body: await safeJson(res) };
}

async function safeJson(res) {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// Extract a Confluence page id from a URL like
// https://site.atlassian.net/wiki/spaces/KEY/pages/12345/Title
export function pageIdFromUrl(url) {
  if (!url) return null;
  const m = url.match(/\/pages\/(\d+)/);
  return m ? m[1] : null;
}

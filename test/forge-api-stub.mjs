// Test stub for @forge/api. The real package returns functions that only work
// inside a Forge invocation; here every product call delegates to whatever the
// current test installed on globalThis.__dgMock, looked up per call so tests
// can swap scenarios freely.

function missing(name) {
  return async () => {
    throw new Error(`No ${name} mock installed (set globalThis.__dgMock)`);
  };
}

function product(name) {
  return (...args) => {
    const fn = globalThis.__dgMock?.[name];
    return (fn ?? missing(name))(...args);
  };
}

const api = {
  asUser: () => ({
    requestJira: product('jira'),
    requestConfluence: product('confluence'),
    requestTeamworkGraph: product('twg'),
  }),
  asApp: () => ({
    requestJira: product('jira'),
    requestConfluence: product('confluence'),
    requestTeamworkGraph: product('twg'),
  }),
};

export function route(strings, ...params) {
  let out = strings[0] ?? '';
  params.forEach((p, i) => {
    out += `${p instanceof URLSearchParams ? p.toString() : String(p)}${strings[i + 1] ?? ''}`;
  });
  return out;
}

export function assumeTrustedRoute(s) {
  return s;
}

export default api;

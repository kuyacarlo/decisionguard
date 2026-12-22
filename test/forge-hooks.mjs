// Node module customization hooks for tests: redirect Forge packages to local
// stubs so src modules can run under plain `node --test` without a Forge
// runtime. Registered via module.register() before the modules under test are
// dynamically imported.

const STUBS = {
  '@forge/api': './forge-api-stub.mjs',
  '@forge/resolver': './forge-resolver-stub.mjs',
};

export async function resolve(specifier, context, nextResolve) {
  const stub = STUBS[specifier];
  if (stub) {
    return {
      url: new URL(stub, import.meta.url).href,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}

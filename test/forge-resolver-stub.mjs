// Test stub for @forge/resolver. Mirrors the real class contract
// (define/getDefinitions, {call:{functionKey,payload},context} envelope,
// JSON-sanitized object results) closely enough for handler tests. The real
// package's ESM interop does not survive plain `node --test`, so tests run
// against this faithful copy.

class Resolver {
  constructor() {
    this.functions = {};
  }

  define(functionKey, cb) {
    if (!cb || typeof cb !== 'function') {
      throw new Error(`Resolver definition '${functionKey}' callback must be a 'function'.`);
    }
    if (functionKey in this.functions) {
      throw new Error(`Resolver definition '${functionKey}' already exists.`);
    }
    this.functions[functionKey] = cb;
    return this;
  }

  getDefinitions() {
    const functions = this.functions;
    return async ({ call, context } = {}) => {
      const { functionKey, payload, jobId } = call ?? {};
      const cb = functions[functionKey];
      if (!cb) {
        throw new Error(`Resolver has no definition for '${functionKey}'.`);
      }
      const result = await cb({
        payload: payload || {},
        context: { ...(context ?? {}), jobId },
      });
      if (typeof result === 'object' && result !== null) {
        return JSON.parse(JSON.stringify(result));
      }
      return result;
    };
  }
}

export default Resolver;

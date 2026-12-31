/**
 * Fork switch: the vendor-hosted AI that needs a Genspark sign-in is removed
 * from this build. Only providers the user configures (API key, custom or
 * local endpoint, Codex CLI) can be used.
 *
 * The upstream code stays in place, unreachable, so official updates keep
 * merging cleanly. The provider id 'genspark' survives as the internal value
 * for "nothing configured"; it is never offered and never called.
 *
 * There is deliberately no setting or environment variable for this.
 */
let enabled = false

export function builtInAiEnabled(): boolean {
  return enabled
}

/** Test hook: upstream suites cover the hosted path and run with it on. */
export function setBuiltInAiForTests(on: boolean): void {
  enabled = on
}

/** A catalog as the user may see it: without the vendor-hosted entry. */
export function withoutBuiltInAi<T extends { id: string }>(catalog: readonly T[]): T[] {
  return enabled ? [...catalog] : catalog.filter((entry) => entry.id !== 'genspark')
}

/** Refuses a request to the hosted provider, whatever key it carries. */
export function assertProviderAllowed(provider: string): void {
  if (!enabled && provider === 'genspark') {
    throw new Error('No AI provider is configured. Add your API key in Settings.')
  }
}

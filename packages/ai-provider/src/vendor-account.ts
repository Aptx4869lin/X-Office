// A further account of a catalog vendor (a second Claude key, a work and a
// private OpenAI key). `providers` holds one key per vendor, so every extra one
// is stored as a custom endpoint carrying the vendor's id, and its requests are
// resolved by that vendor's own adapter instead of the generic custom one.
import { AI_PROVIDERS } from './providers'
import type { ProviderAdapter, ResolvedEndpoint } from './registry'
import type { AiProviderConfig, AiProviderId } from './types'

/** The vendor id when `raw` names a catalog vendor that takes an API key, else undefined. */
export function vendorOf(raw: unknown): AiProviderId | undefined {
  if (typeof raw !== 'string') return undefined
  const meta = AI_PROVIDERS.find((m) => m.id === raw)
  if (!meta || meta.id === 'genspark' || meta.needsBaseUrl || meta.needsCliPath) return undefined
  return meta.id
}

export function resolveVendorAccount(
  adapter: ProviderAdapter,
  config: AiProviderConfig,
): ResolvedEndpoint {
  const { profile: _profile, ...own } = config
  const resolved = adapter.resolveEndpoint({ ...own, baseUrl: own.baseUrl?.trim() || undefined })
  // the custom adapter claims vision for every server; a text-only vendor stays text-only
  return adapter.capabilities.vision ? resolved : { ...resolved, vision: false }
}

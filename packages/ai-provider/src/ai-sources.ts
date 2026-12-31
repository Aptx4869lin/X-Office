// The user's AI sources as one flat list: vendors with a key, the Codex CLI,
// further accounts of a vendor, and self-hosted servers. The settings file keeps
// its shape (`providers` + `customEndpoints`); this is only the view of it that
// the settings page shows and edits.
import {
  customEndpointLabel,
  newCustomEndpointId,
  removeCustomEndpoint,
  resolveCustomEndpoints,
  selectCustomEndpoint,
  upsertCustomEndpoint,
} from './custom-endpoints'
import type { AiCustomEndpoint, AiProviderId, AiProviderMeta, AiSettings } from './types'
import { vendorOf } from './vendor-account'

export interface AiSource {
  /** unique within the list */
  readonly key: string
  readonly provider: AiProviderId
  /** set when the source is stored as a custom endpoint */
  readonly endpoint?: string | undefined
  /** whose mark to show: the vendor of a further account, else the provider */
  readonly logo: AiProviderId
  readonly label: string
  readonly model: string
  readonly active: boolean
  /** false for the built-in service, which has no settings to delete */
  readonly removable: boolean
}

type Catalog = readonly AiProviderMeta[]

const hasKey = (settings: AiSettings, id: AiProviderId): boolean =>
  Boolean(settings.providers[id]?.apiKey?.trim())

function endpointSource(settings: AiSettings, ep: AiCustomEndpoint, catalog: Catalog): AiSource {
  const logo = vendorOf(ep.vendor) ?? 'custom'
  return {
    key: `custom:${ep.id}`,
    provider: 'custom',
    endpoint: ep.id,
    logo,
    label: customEndpointLabel(ep, catalog.find((m) => m.id === logo)?.label ?? logo),
    model: ep.model,
    active: settings.provider === 'custom' && settings.customEndpoint === ep.id,
    removable: true,
  }
}

/**
 * Every source that is set up, plus the one being edited. Accounts of one
 * vendor stand together, in catalog order; self-hosted servers come where the
 * catalog lists Custom.
 */
export function listAiSources(settings: AiSettings, catalog: Catalog): AiSource[] {
  const endpoints = settings.customEndpoints ?? []
  const sources: AiSource[] = []
  for (const meta of catalog) {
    if (meta.id !== 'custom') {
      const config = settings.providers[meta.id]
      const active = settings.provider === meta.id
      const configured =
        meta.id === 'genspark' ||
        (meta.needsCliPath
          ? Boolean(config?.model?.trim() || config?.cliPath?.trim())
          : hasKey(settings, meta.id))
      if (configured || active) {
        sources.push({
          key: meta.id,
          provider: meta.id,
          logo: meta.id,
          label: meta.label,
          model: config?.model?.trim() || meta.defaultModel,
          active,
          removable: meta.id !== 'genspark' && configured,
        })
      }
    }
    for (const ep of endpoints) {
      if ((vendorOf(ep.vendor) ?? 'custom') === meta.id) {
        sources.push(endpointSource(settings, ep, catalog))
      }
    }
  }
  return sources
}

export function selectAiSource(
  settings: AiSettings,
  source: Pick<AiSource, 'provider' | 'endpoint'>,
): AiSettings {
  const next = { ...settings, provider: source.provider }
  if (source.endpoint) return selectCustomEndpoint(next, source.endpoint)
  // cloud tools cannot be off with genspark (chat runs through gsk anyway)
  return source.provider === 'genspark' ? { ...next, gskToolsEnabled: true } : next
}

/** "Claude 2": the first number no other source of the list uses. */
function numberedName(settings: AiSettings, label: string): string {
  const taken = new Set((settings.customEndpoints ?? []).map((e) => e.name))
  let n = 2
  while (taken.has(`${label} ${n}`)) n += 1
  return `${label} ${n}`
}

/**
 * Start a new source of this provider and make it the current one. The first
 * account of a vendor uses the vendor's own slot; once that holds a key, the
 * next one becomes an endpoint of its own, so no key is ever overwritten.
 */
export function addAiSource(settings: AiSettings, meta: AiProviderMeta): AiSettings {
  const vendor = vendorOf(meta.id)
  if (meta.id !== 'custom' && !(vendor && hasKey(settings, vendor))) {
    return selectAiSource(settings, { provider: meta.id })
  }
  const endpoint: AiCustomEndpoint = {
    id: newCustomEndpointId(),
    name: vendor ? numberedName(settings, meta.label) : '',
    baseUrl: '',
    apiKey: '',
    model: vendor ? meta.defaultModel : '',
    ...(vendor ? { vendor } : {}),
  }
  return { ...upsertCustomEndpoint(settings, endpoint, true), provider: 'custom' }
}

/**
 * Forget a source together with its key. When it was the current one the first
 * remaining source takes over, or the first vendor of the catalog that takes a
 * key when none is left.
 */
export function removeAiSource(
  settings: AiSettings,
  source: AiSource,
  catalog: Catalog,
): AiSettings {
  let next: AiSettings
  if (source.endpoint) {
    // removing an entry falls back to the first one, which must not replace the user's pick
    const kept = settings.customEndpoint
    next = removeCustomEndpoint(settings, source.endpoint)
    if (kept && kept !== source.endpoint) next = selectCustomEndpoint(next, kept)
  } else {
    const model = catalog.find((m) => m.id === source.provider)?.defaultModel ?? ''
    next = resolveCustomEndpoints({
      ...settings,
      providers: { ...settings.providers, [source.provider]: { apiKey: '', model } },
    })
  }
  if (!source.active) return next
  const heir = listAiSources(next, catalog).find((s) => s.key !== source.key)
  if (heir) return selectAiSource(next, heir)
  const first = catalog.find((m) => vendorOf(m.id))
  return first ? { ...next, provider: first.id } : next
}

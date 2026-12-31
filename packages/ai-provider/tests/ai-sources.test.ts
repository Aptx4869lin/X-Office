import { describe, expect, it } from 'vitest'
import {
  AI_PROVIDERS,
  activeProvider,
  addAiSource,
  defaultAiSettings,
  getProviderAdapter,
  listAiSources,
  removeAiSource,
  resolveAiSettings,
  resolveCustomEndpoints,
  selectAiSource,
  upsertCustomEndpoint,
  vendorOf,
  withoutBuiltInAi,
  type AiSettings,
} from '../src/index'
import { endpointSupportsVision } from '../src/registry'
import { sanitizeAiSettings } from '../src/ai-settings-guard'

const catalog = withoutBuiltInAi(AI_PROVIDERS).filter((m) => m.id !== 'genspark')
const metaOf = (id: string) => AI_PROVIDERS.find((m) => m.id === id)!

function withKey(settings: AiSettings, apiKey: string): AiSettings {
  if (settings.provider !== 'custom') {
    const config = settings.providers[settings.provider]
    return {
      ...settings,
      providers: { ...settings.providers, [settings.provider]: { ...config, apiKey } },
    }
  }
  const ep = settings.customEndpoints!.find((e) => e.id === settings.customEndpoint)!
  return upsertCustomEndpoint(settings, { ...ep, apiKey }, true)
}

/** Claude, a second Claude, DeepSeek; the last one added is in use */
function three(): AiSettings {
  let s = withKey(addAiSource(defaultAiSettings(), metaOf('anthropic')), 'key-a')
  s = withKey(addAiSource(s, metaOf('anthropic')), 'key-b')
  return withKey(addAiSource(s, metaOf('deepseek')), 'key-d')
}

const labels = (s: AiSettings) => listAiSources(s, catalog).map((x) => x.label)
const active = (s: AiSettings) => listAiSources(s, catalog).find((x) => x.active)?.label
const source = (s: AiSettings, label: string) =>
  listAiSources(s, catalog).find((x) => x.label === label)!

describe('AI sources', () => {
  it('keeps several vendors and several keys of one vendor side by side', () => {
    const s = three()
    expect(labels(s)).toEqual(['Claude', 'Claude 2', 'DeepSeek'])
    expect(active(s)).toBe('DeepSeek')
    expect(s.providers.anthropic.apiKey).toBe('key-a')
  })

  it('switches the key requests go out with', () => {
    const all = three()
    const first = selectAiSource(all, source(all, 'Claude'))
    expect(first.providers[activeProvider(first)].apiKey).toBe('key-a')
    const second = selectAiSource(all, source(all, 'Claude 2'))
    expect(second.providers[activeProvider(second)].apiKey).toBe('key-b')
  })

  it('survives the save gate and a reload', () => {
    const s = three()
    const saved = JSON.parse(JSON.stringify(sanitizeAiSettings(s)))
    const read = resolveAiSettings(saved, defaultAiSettings())
    expect(labels(read)).toEqual(labels(s))
    const second = selectAiSource(read, source(read, 'Claude 2'))
    expect(activeProvider(second)).toBe('custom')
    expect(second.providers.custom.profile?.vendor).toBe('anthropic')
  })

  it('sends a further account exactly as the vendor itself, for every vendor and model', () => {
    const vendors = AI_PROVIDERS.filter((m) => vendorOf(m.id))
    expect(vendors.length).toBeGreaterThan(20)
    for (const meta of vendors) {
      for (const model of meta.models) {
        for (const baseUrl of ['', 'https://mirror.example.com/v1']) {
          const own = { apiKey: 'k', model, ...(baseUrl ? { baseUrl } : {}) }
          const { vision, ...resolved } = getProviderAdapter('custom').resolveEndpoint({
            apiKey: 'k',
            model,
            baseUrl,
            profile: { vendor: meta.id },
          })
          expect(resolved).toEqual(getProviderAdapter(meta.id).resolveEndpoint(own))
          expect(vision).toBe(getProviderAdapter(meta.id).capabilities.vision ? undefined : false)
        }
      }
    }
  })

  it('does not send images to a further account of a text-only vendor', () => {
    let s = withKey(addAiSource(defaultAiSettings(), metaOf('mistral')), 'a')
    s = withKey(addAiSource(s, metaOf('mistral')), 'b')
    expect(s.provider).toBe('custom')
    expect(endpointSupportsVision(s)).toBe(false)
  })

  it('is not usable before its key is filled in', () => {
    const s = addAiSource(three(), metaOf('deepseek'))
    expect(active(s)).toBe('DeepSeek 2')
    expect(activeProvider(s)).toBe('genspark')
  })

  it('moves a retired model of a further account to its successor', () => {
    const s = withKey(addAiSource(three(), metaOf('deepseek')), 'e')
    s.customEndpoints = s.customEndpoints!.map((e) =>
      e.vendor === 'deepseek' ? { ...e, model: 'deepseek-chat' } : e,
    )
    expect(resolveAiSettings(s, defaultAiSettings()).providers.custom.model).toBe('deepseek-flash')
  })

  it('removes only the chosen source and hands over when it was in use', () => {
    const s = three()
    const without = removeAiSource(s, source(s, 'DeepSeek'), catalog)
    expect(labels(without)).toEqual(['Claude', 'Claude 2'])
    expect(active(without)).toBe('Claude')
    expect(without.providers.deepseek.apiKey).toBe('')
    const kept = removeAiSource(s, source(s, 'Claude'), catalog)
    expect(labels(kept)).toEqual(['Claude 2', 'DeepSeek'])
    expect(active(kept)).toBe('DeepSeek')
  })

  it('keeps the server in use when another server is removed', () => {
    let s = defaultAiSettings()
    for (const name of ['One', 'Two', 'Three']) {
      s = addAiSource(s, metaOf('custom'))
      const ep = s.customEndpoints!.at(-1)!
      s = upsertCustomEndpoint(s, { ...ep, name, baseUrl: 'http://127.0.0.1:1/v1', model: 'm' })
    }
    s = removeAiSource(s, source(s, 'Two'), catalog)
    expect(labels(s)).toEqual(['One', 'Three'])
    expect(active(s)).toBe('Three')
  })

  it('falls back to an empty first vendor when the last source is removed', () => {
    let s = withKey(addAiSource(defaultAiSettings(), metaOf('anthropic')), 'k')
    s = removeAiSource(s, source(s, 'Claude'), catalog)
    expect(labels(s)).toEqual(['Claude'])
    expect(activeProvider(s)).toBe('genspark')
  })

  it('ignores a vendor id that is not a keyed vendor', () => {
    for (const vendor of ['genspark', 'codex', 'custom', 'nope', 3]) {
      expect(vendorOf(vendor)).toBeUndefined()
    }
    const s = resolveCustomEndpoints({
      ...defaultAiSettings(),
      customEndpoints: [
        {
          id: 'a',
          name: 'My server ',
          baseUrl: 'http://x/v1',
          apiKey: '',
          model: 'm',
          vendor: 'codex',
        },
      ],
    })
    expect(s.customEndpoints![0]!.vendor).toBeUndefined()
    expect(s.customEndpoints![0]!.name).toBe('My server ')
  })
})

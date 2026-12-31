/**
 * @vitest-environment jsdom
 */
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AI_PROVIDERS, activeProvider, defaultAiSettings } from '@genoffice/ai-provider'
import type { AiSettings } from '@genoffice/ai-provider'
import type { HomeApi } from '../src/shared/home-api'
import { LocaleProvider } from '../src/renderer/src/locale'
import { SettingsModal } from '../src/renderer/src/SettingsModal'

const actEnvironment = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }
actEnvironment.IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLDivElement
let root: Root
const setAiSettings = vi.fn(async (_settings: AiSettings) => undefined)

beforeEach(() => {
  setAiSettings.mockClear()
  const settings = defaultAiSettings()
  settings.provider = 'anthropic'
  settings.providers.anthropic = { apiKey: 'key-a', model: 'claude-sonnet-5-6' }
  window.aiOffice = {
    getTheme: async () => 'system',
    getDefaultSaveDir: async () => '',
    getAnalyticsEnabled: async () => true,
    getAiPanelPrefs: async () => ({ fontSize: 'medium', customFontSize: 14, spellcheck: true }),
    getUpdateChannel: async () => 'stable',
    getAppVersion: async () => '1.0.0',
    githubStars: async () => null,
    getAiProviders: () =>
      AI_PROVIDERS.filter((m) => m.id !== 'genspark').map((m) => ({ ...m, defaultBaseUrl: '' })),
    getAiSettings: async () => settings,
    setAiSettings,
  } as unknown as HomeApi
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

async function openAiPane(): Promise<void> {
  await act(async () => {
    root.render(
      createElement(
        LocaleProvider,
        { initial: 'en' },
        createElement(SettingsModal, {
          status: null,
          loggingOut: false,
          loginWaiting: false,
          loginUrl: null,
          urlCopied: false,
          onOpenLoginUrl: vi.fn(),
          onCopyLoginUrl: vi.fn(),
          onClose: vi.fn(),
          onLogin: vi.fn(),
          onLogout: vi.fn(),
        }),
      ),
    )
    await Promise.resolve()
  })
  const nav = Array.from(host.querySelectorAll<HTMLButtonElement>('.set-nav-item')).find((button) =>
    button.textContent?.includes('AI Model'),
  )
  await click(nav!)
}

async function click(button: HTMLButtonElement): Promise<void> {
  await act(async () => {
    button.click()
    await Promise.resolve()
  })
}

const names = () =>
  Array.from(host.querySelectorAll('.set-ai-source-name')).map((el) => el.textContent)
const row = (name: string) =>
  Array.from(host.querySelectorAll<HTMLElement>('.set-ai-source')).find(
    (el) => el.querySelector('.set-ai-source-name')?.textContent === name,
  )!

async function add(label: string): Promise<void> {
  await click(host.querySelector<HTMLButtonElement>('.gs-dd-btn[aria-label="Add AI source"]')!)
  const options = host.querySelectorAll<HTMLButtonElement>('.gs-dd-pop [role="option"]')
  await click(Array.from(options).find((o) => o.getAttribute('aria-label') === label)!)
}

async function type(id: string, value: string): Promise<void> {
  const input = host.querySelector<HTMLInputElement>(`#${id}`)!
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
  await act(async () => {
    setter.call(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await Promise.resolve()
  })
}

async function save(): Promise<AiSettings> {
  const button = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent === 'Save',
  )!
  await click(button)
  return setAiSettings.mock.calls.at(-1)![0]
}

it('adds a second key for a vendor, names it, and keeps the first', async () => {
  await openAiPane()
  expect(names()).toEqual(['Claude'])
  expect(row('Claude').textContent).toContain('In use')

  await add('Claude')
  expect(names()).toEqual(['Claude', 'Claude 2'])
  // no key yet, so nothing claims to be in use, and the server-only fields stay away
  expect(host.querySelector('.set-ai-source-state')).toBeNull()
  expect(host.querySelector('#set-ai-endpoint-idle')).toBeNull()

  await type('set-ai-key', 'key-b')
  await type('set-ai-endpoint-name', 'Claude ')
  await type('set-ai-endpoint-name', 'Claude work')
  expect(row('Claude work').textContent).toContain('In use')

  const saved = await save()
  expect(saved.providers.anthropic.apiKey).toBe('key-a')
  expect(saved.customEndpoints).toMatchObject([
    { name: 'Claude work', vendor: 'anthropic', apiKey: 'key-b' },
  ])
  expect(saved.providers[activeProvider(saved)].apiKey).toBe('key-b')
})

it('switches with one click and removes a source', async () => {
  await openAiPane()
  await add('DeepSeek')
  await type('set-ai-key', 'key-d')
  await click(row('Claude').querySelector<HTMLButtonElement>('.set-ai-source-pick')!)
  expect(host.querySelector<HTMLInputElement>('#set-ai-key')!.value).toBe('key-a')
  await click(row('DeepSeek').querySelector<HTMLButtonElement>('.set-btn')!)
  expect(names()).toEqual(['Claude'])
  expect((await save()).providers.deepseek.apiKey).toBe('')
})

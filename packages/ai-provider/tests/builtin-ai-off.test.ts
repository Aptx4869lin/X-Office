import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AI_PROVIDERS, chatForProvider, streamForProvider, withoutBuiltInAi } from '../src/index'
import { AiCreditsError } from '../src/index'
import { setBuiltInAiForTests } from '../src/builtin-ai'

const config = { apiKey: 'gsk-stored-key', model: 'claude-sonnet-5' }

describe('with the hosted AI removed', () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    setBuiltInAiForTests(false)
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    setBuiltInAiForTests(true)
  })

  it('is off unless a test turns it on', async () => {
    vi.resetModules()
    const fresh = await import('../src/builtin-ai')
    expect(fresh.builtInAiEnabled()).toBe(false)
  })

  it('refuses the hosted provider without any request, even with a stored key', async () => {
    const reply = await chatForProvider('genspark', config, 's', 'u')
    expect(reply.ok).toBe(false)
    await expect(
      streamForProvider('genspark', config, 's', [], [], 100, { onDelta: () => {} } as never),
    ).rejects.toThrow('No AI provider is configured')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('still calls a vendor with the key the user entered', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ content: [{ type: 'text', text: 'hi' }] }), { status: 200 }),
    )
    const reply = await chatForProvider('anthropic', { ...config, apiKey: 'sk-mine' }, 's', 'u')
    expect(reply).toMatchObject({ ok: true, content: 'hi' })
    expect(String(fetchMock.mock.calls[0]![0])).toContain('api.anthropic.com')
  })

  it("shows a vendor's own credit notice instead of the hosted top-up message", async () => {
    const notice = 'Your credit balance is exhausted, visit example.com/pricing'
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: notice }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    )
    const error = await streamForProvider(
      'openai',
      { apiKey: 'sk-mine', model: 'gpt-4o' },
      's',
      [],
      [],
      100,
      { onDelta: () => {} } as never,
    ).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(Error)
    expect(error).not.toBeInstanceOf(AiCreditsError)
    expect((error as Error).message).toContain('credit balance')
  })

  it('leaves only the hosted entry out of the catalog', () => {
    const ids = withoutBuiltInAi(AI_PROVIDERS).map((p) => p.id)
    expect(ids).not.toContain('genspark')
    expect(ids).toHaveLength(AI_PROVIDERS.length - 1)
  })
})

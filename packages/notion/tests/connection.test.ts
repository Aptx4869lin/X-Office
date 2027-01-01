import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  accountFrom,
  NotionConnection,
  rateLimitSeconds,
  type ConnectionDeps,
  type SavedConnection,
} from '../src/connection'
import { startFakeNotion } from './fake-notion.mjs'

type Fake = Awaited<ReturnType<typeof startFakeNotion>>
let fake: Fake
let disk: string | null
let opened: string[]
let port = 39100

const make = (over: Partial<ConnectionDeps> = {}): NotionConnection =>
  new NotionConnection({
    load: () => (disk ? (JSON.parse(disk) as SavedConnection) : null),
    save: (saved) => {
      disk = saved && JSON.stringify(saved)
      return true
    },
    // the browser: follows the address to the callback
    openBrowser: async (url) => {
      opened.push(url)
      void fetch(url)
    },
    clientName: 'X Office',
    version: '1',
    onChange: () => undefined,
    donePage: () => 'done',
    server: fake.url,
    port,
    ...over,
  })
const expireSoon = (): void => {
  disk = JSON.stringify({ ...JSON.parse(disk!), expiresAt: Date.now() + 1000 })
}

beforeEach(async () => {
  fake = await startFakeNotion()
  disk = null
  opened = []
  port++
})
afterEach(() => fake.stop())

describe('connecting', () => {
  it('signs in, names the account and offers only the chosen tools', async () => {
    const connection = make()
    await connection.connect()
    const status = connection.status()
    expect(status.phase).toBe('connected')
    expect(status.account).toEqual({ user: 'ada@example.com', workspace: 'Lab' })
    const names = status.tools.map((tool) => tool.name)
    expect(names).toContain('notion-delete-pages')
    expect(names).not.toContain('notion-calendar-create-events')
    expect(names).not.toContain('notion-get-self')
    expect(new URL(opened[0]!).searchParams.get('code_challenge_method')).toBe('S256')
  })

  it('is still connected after a restart, without the browser', async () => {
    await make().connect()
    const later = make()
    await later.resume()
    expect(later.status().tools.length).toBeGreaterThan(0)
    expect(opened).toHaveLength(1)
  })

  it('says so when access is refused, and keeps no sign-in', async () => {
    fake.state.deny = true
    const connection = make()
    await connection.connect()
    expect(connection.status()).toMatchObject({ phase: 'disconnected', error: 'refused' })
    expect(JSON.parse(disk!).tokens).toBeUndefined()
  })

  it('ignores a callback that does not carry this sign-in', async () => {
    const codes: number[] = []
    const connection = make({
      openBrowser: async (url) => {
        const forged = await fetch(`http://127.0.0.1:${port}/callback?code=evil&state=guess`)
        codes.push(forged.status)
        void fetch(url)
      },
    })
    await connection.connect()
    expect(codes).toEqual([404])
    expect(connection.status().phase).toBe('connected')
  })

  it('reports a port in use, and can be cancelled', async () => {
    const first = make({ openBrowser: async () => undefined })
    const waiting = first.connect()
    await expect.poll(() => fake.state.registrations).toBe(1)
    const second = make()
    await second.connect()
    expect(second.status().error).toBe('port')
    first.cancelConnect()
    await waiting
    expect(first.status()).toMatchObject({ phase: 'disconnected' })
    expect(first.status().error).toBeUndefined()
  })

  it('forgets everything on disconnect and ends the access at Notion', async () => {
    const connection = make()
    await connection.connect()
    const { refresh } = fake.state
    await connection.disconnect()
    expect(disk).toBeNull()
    expect(connection.status()).toMatchObject({ phase: 'disconnected', tools: [] })
    expect(fake.state.revoked).toEqual([refresh])
  })
})

describe('calls', () => {
  it('renews an old access once for many calls at the same time', async () => {
    await make().connect()
    expireSoon()
    const connection = make()
    await Promise.all([1, 2, 3].map((n) => connection.call('notion-fetch', { id: String(n) })))
    expect(fake.state.refreshes).toBe(1)
  })

  it('asks for a new sign-in when the access has ended, without opening the browser', async () => {
    await make().connect()
    expireSoon()
    fake.state.refuseRefresh = true
    const connection = make()
    await expect(connection.call('notion-search', { query: 'x' })).rejects.toThrow()
    expect(connection.status().phase).toBe('expired')
    expect(opened).toHaveLength(1)
  })

  it('takes up a call again in a new session, and once more after a rate limit', async () => {
    const connection = make()
    await connection.connect()
    fake.state.calls.length = 0
    fake.state.session = 'forgotten'
    fake.state.next.push({
      content: [],
      isError: true,
      structuredContent: { error: { code: 'rate_limited', retry_after_seconds: 0 } },
    })
    const result = await connection.call('notion-search', { query: 'x' })
    expect(result.isError).toBe(false)
    expect(fake.state.calls).toHaveLength(2)
  })
})

it('reads the account and the rate limit from either form', () => {
  const content = [{ type: 'text' as const, text: '{"user_name":"Ada","workspace_name":"Lab"}' }]
  expect(accountFrom({ content })).toEqual({ user: 'Ada', workspace: 'Lab' })
  expect(accountFrom({ content: [{ type: 'text', text: 'hello' }] })).toEqual({})
  expect(rateLimitSeconds({ content: [], isError: true })).toBeNull()
})

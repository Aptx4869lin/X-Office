import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { NOTION_CHANNELS as C, type NotionApproval, type NotionCallResult } from '../src/index'
import { registerNotionIpc, titleFrom } from '../src/main'
import { siteUserAgent } from '../src/site'
import { createStore } from '../src/store'
import { startFakeNotion } from './fake-notion.mjs'

const { handlers, listeners, all } = vi.hoisted(() => ({
  handlers: new Map<string, (...args: unknown[]) => unknown>(),
  listeners: new Map<string, (...args: unknown[]) => unknown>(),
  all: [] as unknown[],
}))
vi.mock('electron', () => ({
  app: { on: () => undefined, getPath: () => '/tmp', getName: () => 'test' },
  ipcMain: {
    handle: (channel: string, run: (...args: unknown[]) => unknown) => handlers.set(channel, run),
    on: (channel: string, run: (...args: unknown[]) => unknown) => listeners.set(channel, run),
  },
  shell: { openExternal: async (url: string) => void fetch(url) },
  webContents: { getAllWebContents: () => all },
  session: {},
  WebContentsView: class {},
}))

class Page extends EventEmitter {
  approvals: NotionApproval[] = []
  gone: string[] = []
  constructor(readonly id: number) {
    super()
    all.push(this)
  }
  isDestroyed = (): boolean => false
  send(channel: string, value: unknown): void {
    if (channel === C.approval) this.approvals.push(value as NotionApproval)
    if (channel === C.approvalGone) this.gone.push(value as string)
  }
}
const cipher = {
  isAvailable: () => true,
  encrypt: (plain: string) => Buffer.from(plain).toString('base64'),
  decrypt: (blob: string) => Buffer.from(blob, 'base64').toString(),
}
const invoke = <T>(channel: string, page: Page, ...args: unknown[]) =>
  handlers.get(channel)!({ sender: page }, ...args) as Promise<T>
const emit = (channel: string, page: Page, ...args: unknown[]) =>
  listeners.get(channel)!({ sender: page }, ...args)

let dir: string
let fake: Awaited<ReturnType<typeof startFakeNotion>>
let page: Page
let nextId = 1
const edit = { page_id: 'p1', command: 'insert_content', content: 'milk' }
const run = (tool: string, args: object, chat = 'a', callId = String(nextId++)) =>
  invoke<NotionCallResult>(C.call, page, { callId, chat, tool, args })
const asked = async (): Promise<NotionApproval> => {
  await expect.poll(() => page.approvals.length).toBeGreaterThan(0)
  return page.approvals.shift()!
}
const changes = () => fake.state.calls.filter((call) => !/fetch|self/.test(call.name))

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'notion-'))
  fake = await startFakeNotion()
  registerNotionIpc({
    file: join(dir, 'sign-in.json'),
    cipher,
    version: '1',
    openTab: () => undefined,
    server: fake.url,
    port: 39090,
  })
  page = new Page(1)
  await invoke(C.connect, page)
})
afterAll(async () => {
  await fake.stop()
  rmSync(dir, { recursive: true })
})
beforeEach(() => {
  page = new Page(nextId++)
  fake.state.calls.length = 0
})

describe('changes', () => {
  it('reads without asking', async () => {
    const result = await run('notion-fetch', { id: 'p1' })
    expect(result).toMatchObject({ isError: false, mutated: false })
    expect(result.output).toContain('Buy tea.')
    expect(page.approvals).toHaveLength(0)
  })

  it('sends nothing until the user agrees', async () => {
    const done = run('notion-update-page', edit)
    const approval = await asked()
    expect(approval).toMatchObject({ targets: ['Plan'], always: false, action: 'edit' })
    expect(changes()).toHaveLength(0)
    emit(C.answer, page, approval.id, true, false)
    expect(await done).toMatchObject({ isError: false, mutated: true })
    expect(changes()).toHaveLength(1)
    expect(page.gone).toEqual([approval.id])
    // once is once
    const again = run('notion-update-page', edit)
    emit(C.answer, page, (await asked()).id, false, false)
    expect((await again).output).toContain('declined')
    expect(changes()).toHaveLength(1)
  })

  it('takes an agreed change back, without offering that to the AI', async () => {
    fake.state.pages = [{ at: 0, text: 'Buy tea.' }]
    const done = run('notion-update-page', { ...edit, allow_async: true })
    emit(C.answer, page, (await asked()).id, true, false)
    const { change } = await done
    expect(changes()[0]!.arguments).toEqual(edit)
    expect(fake.state.pages.at(-1)!.text).toBe('Buy tea. Buy milk.')
    expect(await invoke(C.undo, page, [change], false)).toEqual({ state: 'done', partly: false })
    expect(fake.state.pages.at(-1)!.text).toBe('Buy tea.')
    expect((await run('notion-restore-version', { page: 'p1' })).isError).toBe(true)
  })

  it('takes no answer from another page', async () => {
    const done = run('notion-update-page', edit)
    const approval = await asked()
    emit(C.answer, new Page(nextId++), approval.id, true, true)
    emit(C.answer, page, approval.id, false, false)
    expect((await done).isError).toBe(true)
    expect(changes()).toHaveLength(0)
  })

  it('remembers for one conversation only, and never for deleting', async () => {
    const first = run('notion-update-page', edit)
    emit(C.answer, page, (await asked()).id, true, true)
    await first
    await run('notion-update-page', edit)
    expect(page.approvals).toHaveLength(0)
    expect(changes()).toHaveLength(2)

    const other = run('notion-update-page', edit, 'b')
    emit(C.answer, page, (await asked()).id, false, false)
    await other

    const removal = run('notion-delete-pages', { page_ids: ['p1'], user_confirmed: true })
    const approval = await asked()
    expect(approval.always).toBe(true)
    emit(C.answer, page, approval.id, true, true)
    await removal
    expect(changes().at(-1)?.arguments).toEqual({ page_ids: ['p1'], user_confirmed: true })
    const next = run('notion-delete-pages', { page_ids: ['p2'] })
    emit(C.answer, page, (await asked()).id, false, false)
    expect((await next).isError).toBe(true)
  })

  it('drops the question when the user presses Stop', async () => {
    const done = run('notion-update-page', edit, 'a', 'stop-me')
    const approval = await asked()
    emit(C.cancelCall, page, 'stop-me')
    expect((await done).output).toContain('Stopped')
    expect(page.gone).toEqual([approval.id])
    expect(changes()).toHaveLength(0)
  })

  it('refuses tools that are not offered', async () => {
    expect((await run('notion-calendar-create-events', {})).isError).toBe(true)
    expect(fake.state.calls).toHaveLength(0)
  })
})

it('tells whether the AI’s account can open a page', async () => {
  expect(await invoke(C.canRead, page, 'p1')).toBe(true)
  expect(await invoke(C.canRead, page, 'dead')).toBe(false)
})

it('keeps the sign-in encrypted, or only in memory', () => {
  const file = join(dir, 'sign-in.json')
  expect(readFileSync(file, 'utf8')).not.toContain('access')
  const store = createStore(file, { ...cipher, isAvailable: () => false })
  expect(store.save({ tokens: { access_token: 'x', token_type: 'bearer' } })).toBe(false)
  expect(existsSync(file)).toBe(false)
})

it('looks like the browser it is, without the Electron token', () => {
  const agent = siteUserAgent(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) XOffice/0.1 Chrome/150.0.1.2 Electron/43.0.0 Safari/537.36',
    '150.0.1.2',
  )
  expect(agent).toMatch(/^Mozilla\/5\.0 \(Macintosh; .*Chrome\/150\.0\.0\.0 Safari/)
  expect(agent).not.toContain('Electron')
  expect(titleFrom({ content: [{ type: 'text', text: 'x "title": "Plan" y' }] })).toBe('Plan')
})

import { beforeEach, describe, expect, it } from 'vitest'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { NotionUndo } from '../src/undo'

const ID = '0123456789abcdef0123456789abcdef'
const reply = (value: unknown, isError = false): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(value) }],
  isError,
})

/** pages with a history, as Notion keeps it */
let pages: Map<string, { at: number; text: string }[]>
let calls: { tool: string; args: Record<string, unknown> }[]
let clock: number
let broken: string
let idle: boolean
let missing: string
let undo: NotionUndo

const key = (id: string) => id.slice(-32)
const textOf = (id: string) => pages.get(key(id))?.at(-1)?.text
const write = (id: string, text: string) => {
  const history = pages.get(key(id)) ?? []
  pages.set(key(id), [...history, { at: ++clock, text }])
}
const serve = async (tool: string, args: Record<string, unknown>): Promise<CallToolResult> => {
  clock++
  if (tool === broken) return reply('no', true)
  if (tool === 'notion-fetch') {
    const text = textOf(args.id as string)
    return text === undefined ? reply('object_not_found', true) : reply({ text })
  }
  calls.push({ tool, args })
  if (tool === 'notion-restore-version' && !idle) {
    const time = Date.parse(args.time as string)
    write(
      args.page as string,
      pages
        .get(key(args.page as string))!
        .filter((v) => v.at <= time)
        .at(-1)!.text,
    )
  }
  return reply({ ok: true })
}
const change = async (tool: string, args: Record<string, unknown>, text?: string) => {
  const step = await undo.prepare(tool, args)
  if (text) write(args.page_id as string, text)
  return undo.record(step, reply(tool === 'notion-create-pages' ? { pages: [{ id: 'new' }] } : {}))
}
const edit = (text: string, page_id = ID) => change('notion-update-page', { page_id }, text)

beforeEach(() => {
  clock = 1000
  calls = []
  broken = missing = ''
  idle = false
  pages = new Map([[ID, [{ at: 0, text: 'tea' }]]])
  undo = new NotionUndo({ call: serve, has: (t) => t !== missing, now: () => clock, watchMs: 0 })
})

describe('undo', () => {
  it('puts the page back as it was, once for all edits of an answer', async () => {
    const ids = [
      await edit('tea milk'),
      await edit('tea milk egg', `https://www.notion.so/Plan-${ID}`),
    ]
    expect(await undo.undo(ids, false)).toEqual({ state: 'done', partly: false })
    expect(textOf(ID)).toBe('tea')
    expect(calls).toHaveLength(1)
    expect(calls[0]!.args.user_confirmed).toBe(true)
  })

  it('asks before it takes later edits along', async () => {
    const id = await edit('tea milk')
    write(ID, 'tea milk, and mine')
    expect((await undo.undo([id], false)).state).toBe('ask')
    expect(calls).toHaveLength(0)
    expect((await undo.undo([id], true)).state).toBe('done')
    expect(textOf(ID)).toBe('tea')
  })

  it('asks when it cannot tell whether the page was edited', async () => {
    const id = await edit('tea milk')
    broken = 'notion-fetch'
    expect((await undo.undo([id], false)).state).toBe('ask')
  })

  it('never brings an older change back', async () => {
    const first = await edit('one')
    const second = await edit('two')
    expect((await undo.undo([first], false)).state).toBe('ask')
    await undo.undo([first], true)
    expect(textOf(ID)).toBe('tea')
    await undo.undo([second], false)
    expect(textOf(ID)).toBe('tea')
  })

  it('moves new pages to the trash and takes deleted ones out', async () => {
    pages.set('new', [{ at: 0, text: 'new page' }])
    const made = await change('notion-create-pages', { pages: [{}] })
    const gone = await change('notion-delete-pages', { page_ids: [ID] })
    expect((await undo.undo([made, gone], false)).state).toBe('done')
    expect(calls).toEqual([
      { tool: 'notion-restore-pages', args: { page_ids: [ID] } },
      { tool: 'notion-delete-pages', args: { page_ids: ['new'], user_confirmed: true } },
    ])
  })

  it('says what it could not do', async () => {
    const id = await edit('tea milk')
    const comment = await change('notion-create-comment', { page_id: ID })
    expect(await undo.undo([id, comment], false)).toEqual({ state: 'done', partly: true })
    expect(await undo.undo([comment], false)).toEqual({ state: 'failed', partly: true })
    missing = 'notion-restore-version'
    expect((await undo.undo([await edit('fig')], false)).state).toBe('failed')
    missing = ''

    idle = true
    expect((await undo.undo([await edit('egg')], false)).state).toBe('pending')
    const last = await edit('rice')
    broken = 'notion-restore-version'
    expect((await undo.undo([last], false)).state).toBe('failed')
    broken = ''
    idle = false
    expect((await undo.undo([last], false)).state).toBe('done')
    expect((await undo.undo(['unknown'], true)).state).toBe('failed')
  })
})

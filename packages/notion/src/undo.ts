import { createHash, randomUUID } from 'node:crypto'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { resultText } from './connection'
import type { NotionUndoResult } from './index'

const RESTORE = 'notion-restore-version'
const TRASH = 'notion-delete-pages'
const UNTRASH = 'notion-restore-pages'
const MAX_CHANGES = 200

interface Step {
  kind: 'restore' | 'trash' | 'untrash'
  ids: string[]
  /** restore: Notion's time just before the change */
  before: number
  /** how each page read right after the change; missing when that is not known */
  after: Map<string, string>
}

interface Change {
  /** null: Notion has no way back for it */
  step: Step | null
  /** the page is still being read after the change */
  settled: Promise<void>
}

export interface UndoDeps {
  call(tool: string, args: Record<string, unknown>): Promise<CallToolResult>
  has(tool: string): boolean
  /** Notion's clock, not this computer's; never ahead of it */
  now(): number
  /** how long to watch for a restore, which Notion finishes in the background */
  watchMs?: number
}

/** the same page, whether it was named by its id or its address */
const keyOf = (id: string): string => {
  const plain = id.split(/[?#]/)[0]!.replaceAll('-', '')
  return (/[0-9a-f]{32}$/i.exec(plain)?.[0] ?? plain).toLowerCase()
}
const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []

/** ids of the pages a call made */
export function createdIds(result: CallToolResult): string[] {
  try {
    const data = (result.structuredContent ?? JSON.parse(resultText(result))) as {
      pages?: unknown
      page_id?: unknown
    }
    const pages = Array.isArray(data.pages) ? data.pages : [{ id: data.page_id }]
    return strings(pages.map((page: { id?: unknown } | null) => page?.id))
  } catch {
    return []
  }
}

/** Takes the AI's changes back, with Notion's own page history and trash. */
export class NotionUndo {
  private readonly changes = new Map<string, Change>()
  private busy = false

  constructor(private readonly deps: UndoDeps) {}

  clear(): void {
    this.changes.clear()
  }

  /** Before a change is sent: what is needed to take it back. */
  async prepare(tool: string, args: Record<string, unknown>): Promise<Step | null> {
    const step = (kind: Step['kind'], ids: string[]): Step => ({
      kind,
      ids,
      before: this.deps.now(),
      after: new Map(),
    })
    if (tool === 'notion-update-page' && typeof args.page_id === 'string') {
      if (!this.deps.has(RESTORE)) return null
      // also sets the clock by Notion's latest answer
      await this.look(args.page_id)
      return step('restore', [args.page_id])
    }
    if (tool === 'notion-create-pages' || tool === 'notion-duplicate-page')
      return this.deps.has(TRASH) ? step('trash', []) : null
    if (tool === TRASH)
      return this.deps.has(UNTRASH) ? step('untrash', strings(args.page_ids)) : null
    return null
  }

  /** After it was sent; without a result it may or may not have been made. */
  record(step: Step | null, result: CallToolResult | null): string {
    const made = step?.kind === 'trash' ? (result ? createdIds(result) : []) : step?.ids
    const known = step && made && made.length > 0 ? { ...step, ids: made } : null
    const id = randomUUID()
    this.changes.set(id, {
      step: known,
      settled:
        known && known.kind !== 'untrash' && result ? this.remember(known) : Promise.resolve(),
    })
    for (const old of this.changes.keys()) {
      if (this.changes.size <= MAX_CHANGES) break
      this.changes.delete(old)
    }
    return id
  }

  /** `force`: the user knows that later edits go too */
  async undo(ids: string[], force: boolean): Promise<NotionUndoResult> {
    const failed: NotionUndoResult = { state: 'failed', partly: false }
    if (this.busy) return failed
    this.busy = true
    try {
      const changes = ids.map((id) => this.changes.get(id))
      if (changes.some((change) => !change)) return failed
      return await this.run(changes as Change[], force)
    } catch {
      return failed
    } finally {
      this.busy = false
    }
  }

  private async run(changes: Change[], force: boolean): Promise<NotionUndoResult> {
    await Promise.all(changes.map(({ settled }) => settled))
    const partly = changes.some(({ step }) => !step)
    if (changes.every(({ step }) => !step)) return { state: 'failed', partly }
    const steps = changes.flatMap(({ step }) => (step && step.ids.length > 0 ? [step] : []))
    if (!force && !(await this.untouched(steps))) return { state: 'ask', partly }

    const made = new Set(steps.filter((s) => s.kind === 'trash').flatMap((s) => s.ids.map(keyOf)))
    let pending = false
    for (const step of [...steps].reverse()) {
      if (step.kind === 'restore') {
        const page = step.ids[0]!
        // a page that goes to the trash needs no restoring
        if (made.has(keyOf(page))) continue
        // one restore covers every change to the page: the first one's time counts
        const first = steps.find(
          (s) => s.kind === 'restore' && s.ids[0] && keyOf(s.ids[0]) === keyOf(page),
        )
        if (first !== step) continue
        if (!(await this.restore(page, step.before))) pending = true
        this.forget(page, step.before)
      } else {
        const result = await this.deps.call(
          step.kind === 'trash' ? TRASH : UNTRASH,
          step.kind === 'trash'
            ? { page_ids: step.ids, user_confirmed: true }
            : { page_ids: step.ids },
        )
        if (result.isError) return { state: 'failed', partly }
        step.ids = []
      }
    }
    return { state: pending ? 'pending' : 'done', partly }
  }

  /** whether the pages still read as the AI left them */
  private async untouched(steps: Step[]): Promise<boolean> {
    const last = new Map<string, { id: string; text: string | undefined }>()
    for (const step of steps)
      if (step.kind !== 'untrash')
        for (const id of step.ids) last.set(keyOf(id), { id, text: step.after.get(keyOf(id)) })
    // a page the AI itself deleted afterwards cannot have been edited since
    for (const step of steps)
      if (step.kind === 'untrash') for (const id of step.ids) last.delete(keyOf(id))
    const same = await Promise.all(
      [...last.values()].map(async ({ id, text }) => !!text && (await this.look(id)) === text),
    )
    return same.every(Boolean)
  }

  /** false when Notion took it on but the page does not show it yet */
  private async restore(page: string, before: number): Promise<boolean> {
    const now = await this.look(page)
    const result = await this.deps.call(RESTORE, {
      page,
      time: new Date(before).toISOString(),
      user_confirmed: true,
    })
    if (result.isError) throw new Error(resultText(result))
    const end = Date.now() + (this.deps.watchMs ?? 20_000)
    for (;;) {
      const text = await this.look(page)
      if (now && text && text !== now) return true
      if (Date.now() >= end) return false
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }

  /** Changes made after that time went with it; undoing them later would bring older ones back. */
  private forget(page: string, since: number): void {
    for (const { step } of this.changes.values())
      if (step?.kind === 'restore' && step.before >= since)
        step.ids = step.ids.filter((id) => keyOf(id) !== keyOf(page))
  }

  private async remember(step: Step): Promise<void> {
    await Promise.all(
      step.ids.map(async (id) => {
        const text = await this.look(id)
        if (text) step.after.set(keyOf(id), text)
      }),
    )
  }

  /** a fingerprint of the page; its text is not kept */
  private async look(id: string): Promise<string | undefined> {
    const result = await this.deps.call('notion-fetch', { id }).catch(() => null)
    return result && !result.isError
      ? createHash('sha256').update(resultText(result)).digest('hex')
      : undefined
  }
}

import { randomUUID } from 'node:crypto'
import { ipcMain, shell, webContents, type WebContents } from 'electron'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { createI18n, getUiLang } from '@genoffice/i18n'
import { NotionConnection, resultText } from './connection'
import {
  confirmedArgs,
  decide,
  describeChange,
  NOTION_CHANNELS,
  targetIds,
  withoutClaims,
  type NotionApproval,
  type NotionCall,
  type NotionCallResult,
  type NotionSiteCommand,
  type NotionStatus,
  type SiteBounds,
} from './index'
import { commandSite, placeSite, siteState } from './site'
import { createStore, type Cipher } from './store'
import { notionStrings } from './strings'
import { NotionUndo } from './undo'

export { attachNotionSite, isNotionSite } from './site'

const translate = createI18n(notionStrings)
const MAX_RESULT_CHARS = 80_000
const READY_MS = 8_000
const MAX_TITLES = 10

export interface NotionDeps {
  /** where the encrypted sign-in is kept */
  file: string
  cipher: Cipher
  version: string
  openTab(): void
  /** another server and port, for tests */
  server?: string
  port?: number
}

interface Pending {
  sender: number
  settle(answer: { allow: boolean; remember: boolean }): void
}

const failure = (output: string, mutated = false): NotionCallResult => ({
  output,
  isError: true,
  mutated,
})

/** the title in a reply of notion-fetch */
export function titleFrom(result: CallToolResult): string | undefined {
  if (result.isError) return undefined
  const text = resultText(result)
  try {
    const { title } = JSON.parse(text) as { title?: unknown }
    if (typeof title === 'string' && title) return title
  } catch {
    // not JSON: the title stands in the text
  }
  return /"title"\s*:\s*"([^"\n]+)"/.exec(text)?.[1]
}

function donePage(ok: boolean): string {
  const text = translate(getUiLang(), ok ? 'pageDone' : 'pageFailed')
  return `<!doctype html><meta charset="utf-8"><title>X Office</title><style>body{font:16px system-ui;display:grid;place-items:center;height:90vh;color-scheme:light dark}</style><p>${text}</p>`
}

export function registerNotionIpc(deps: NotionDeps): void {
  let made: NotionConnection | null = null
  const broadcast = (status: NotionStatus): void => {
    for (const contents of webContents.getAllWebContents())
      if (watchers.has(contents.id) && !contents.isDestroyed())
        contents.send(NOTION_CHANNELS.statusChanged, status)
  }
  // made on first use: reading the sign-in may reach for the system keychain
  const connection = (): NotionConnection =>
    (made ??= new NotionConnection({
      ...createStore(deps.file, deps.cipher),
      openBrowser: (url) => shell.openExternal(url),
      clientName: 'X Office',
      version: deps.version,
      onChange: broadcast,
      donePage,
      ...(deps.server ? { server: deps.server } : {}),
      ...(deps.port ? { port: deps.port } : {}),
    }))

  const undo = new NotionUndo({
    call: (tool, args) => connection().call(tool, args),
    has: (tool) => connection().has(tool),
    now: () => connection().now(),
  })

  /** pages that asked for the status; only these hear about it, never a web page */
  const watchers = new Set<number>()
  const pending = new Map<string, Pending>()
  const running = new Map<string, AbortController>()
  /** conversations the user lets make ordinary changes without asking */
  const trusted = new Set<string>()

  const handle = (channel: string, run: (sender: WebContents, ...args: never[]) => unknown): void =>
    ipcMain.handle(channel, (event, ...args) => run(event.sender, ...(args as never[])))

  const ask = (
    sender: WebContents,
    approval: NotionApproval,
    signal: AbortSignal,
  ): Promise<{ allow: boolean; remember: boolean }> =>
    new Promise((resolve) => {
      const no = (): void => settle({ allow: false, remember: false })
      const settle: Pending['settle'] = (answer) => {
        pending.delete(approval.id)
        signal.removeEventListener('abort', no)
        if (!sender.isDestroyed()) {
          sender.off('destroyed', no)
          sender.send(NOTION_CHANNELS.approvalGone, approval.id)
        }
        resolve(answer)
      }
      pending.set(approval.id, { sender: sender.id, settle })
      signal.addEventListener('abort', no, { once: true })
      sender.once('destroyed', no)
      sender.send(NOTION_CHANNELS.approval, approval)
    })

  const titlesOf = async (ids: string[], signal: AbortSignal): Promise<Map<string, string>> => {
    const titles = new Map<string, string>()
    await Promise.all(
      ids.slice(0, MAX_TITLES).map(async (id) => {
        const result = await connection()
          .call('notion-fetch', { id }, signal)
          .catch(() => null)
        const title = result && titleFrom(result)
        if (title) titles.set(id, title)
      }),
    )
    return titles
  }

  const call = async (
    sender: WebContents,
    request: NotionCall,
    signal: AbortSignal,
  ): Promise<NotionCallResult> => {
    const { tool, chat } = request
    const args = withoutClaims(request.args)
    const decision = decide(tool, args)
    if (decision === 'refuse') return failure(`X Office does not offer ${tool}.`)
    const trust = `${sender.id}:${chat}`
    if (decision === 'always' || (decision === 'ask' && !trusted.has(trust))) {
      const titles = await titlesOf(targetIds(args), signal)
      if (signal.aborted) return failure('Stopped by the user. Nothing was changed.')
      const answer = await ask(
        sender,
        {
          id: randomUUID(),
          chat,
          always: decision === 'always',
          ...describeChange(tool, args, (id) => titles.get(id) ?? id),
        },
        signal,
      )
      if (!answer.allow)
        return failure(
          signal.aborted
            ? 'Stopped by the user. Nothing was changed.'
            : 'The user declined this change. Nothing was changed. Do not try it again.',
        )
      if (answer.remember && decision === 'ask') trusted.add(trust)
    }
    const writes = decision !== 'run'
    const way = writes ? await undo.prepare(tool, args) : null
    if (signal.aborted) return failure('Stopped by the user. Nothing was changed.')
    try {
      const result = await connection().call(tool, confirmedArgs(tool, args), signal)
      const text = resultText(result) || JSON.stringify(result.structuredContent ?? {})
      return {
        output:
          text.length > MAX_RESULT_CHARS
            ? `${text.slice(0, MAX_RESULT_CHARS)}\n[cut here: ${text.length} characters in all]`
            : text,
        isError: result.isError === true,
        mutated: writes && result.isError !== true,
        ...(writes && !result.isError ? { change: undo.record(way, result) } : {}),
      }
    } catch (error) {
      if (connection().status().phase === 'expired')
        return failure(
          'The Notion sign-in has ended. Ask the user to connect Notion again in Settings.',
        )
      const reason = error instanceof Error ? error.message : String(error)
      const lost = failure(
        writes
          ? `No answer from Notion (${reason}). The change may or may not have been made: fetch the page to see before repeating it.`
          : `Notion could not be reached (${reason}).`,
        writes,
      )
      return writes ? { ...lost, change: undo.record(way, null) } : lost
    }
  }

  const watch = (sender: WebContents): void => {
    if (watchers.has(sender.id)) return
    const { id } = sender
    watchers.add(id)
    sender.once('destroyed', () => watchers.delete(id))
  }
  handle(NOTION_CHANNELS.status, (sender) => {
    watch(sender)
    void connection().resume()
    return connection().status()
  })
  handle(NOTION_CHANNELS.ready, async (sender) => {
    watch(sender)
    let timer: NodeJS.Timeout | undefined
    await Promise.race([
      connection().resume(),
      new Promise((resolve) => (timer = setTimeout(resolve, READY_MS))),
    ])
    clearTimeout(timer)
    return connection().status()
  })
  handle(NOTION_CHANNELS.connect, () => connection().connect())
  handle(NOTION_CHANNELS.cancelConnect, () => connection().cancelConnect())
  handle(NOTION_CHANNELS.disconnect, () => {
    trusted.clear()
    undo.clear()
    for (const controller of running.values()) controller.abort()
    return connection().disconnect()
  })

  handle(NOTION_CHANNELS.call, async (sender, request: NotionCall) => {
    if (
      !request ||
      typeof request.tool !== 'string' ||
      typeof request.chat !== 'string' ||
      typeof request.callId !== 'string' ||
      typeof request.args !== 'object' ||
      request.args === null
    )
      return failure('Malformed call.')
    const key = `${sender.id}:${request.callId}`
    const controller = new AbortController()
    running.set(key, controller)
    try {
      return await call(sender, request, controller.signal)
    } finally {
      running.delete(key)
    }
  })
  handle(NOTION_CHANNELS.undo, (_sender, changes: unknown, force: unknown) =>
    undo.undo(
      Array.isArray(changes) ? changes.filter((id) => typeof id === 'string') : [],
      force === true,
    ),
  )
  ipcMain.on(NOTION_CHANNELS.cancelCall, (event, callId: unknown) =>
    running.get(`${event.sender.id}:${String(callId)}`)?.abort(),
  )
  ipcMain.on(NOTION_CHANNELS.answer, (event, id: unknown, allow: unknown, remember: unknown) => {
    const waiting = pending.get(String(id))
    // only the page that was asked can answer
    if (waiting?.sender === event.sender.id)
      waiting.settle({ allow: allow === true, remember: remember === true })
  })

  handle(NOTION_CHANNELS.canRead, async (_sender, pageId: string) => {
    if (typeof pageId !== 'string' || connection().status().phase !== 'connected') return null
    const result = await connection()
      .call('notion-fetch', { id: pageId })
      .catch(() => null)
    if (!result) return null
    if (!result.isError) return true
    return /not[_ ]found|restricted|no access|unauthorized|permission/i.test(
      resultText(result) + JSON.stringify(result.structuredContent ?? ''),
    )
      ? false
      : null
  })

  handle(NOTION_CHANNELS.openTab, () => deps.openTab())
  handle(NOTION_CHANNELS.siteState, (sender) => siteState(sender.id))
  ipcMain.on(NOTION_CHANNELS.siteBounds, (event, bounds: SiteBounds) => {
    if (bounds && typeof bounds === 'object') placeSite(event.sender, bounds)
  })
  ipcMain.on(NOTION_CHANNELS.siteCommand, (event, command: NotionSiteCommand) =>
    commandSite(event.sender.id, command),
  )
}

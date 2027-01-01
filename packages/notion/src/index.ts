import type { AgentToolDef } from '@genoffice/agent-core'
import type { ChangeView } from './policy'

export * from './policy'
export * from './skill'
export { notionStrings, type NotionStrings } from './strings'

/** Where the connection stands; `expired` asks the user to sign in again. */
export type NotionPhase = 'disconnected' | 'connecting' | 'connected' | 'expired'

export interface NotionStatus {
  phase: NotionPhase
  /** whose Notion the AI acts in */
  account?: NotionAccount
  /** the tools the AI is offered; empty until connected */
  tools: AgentToolDef[]
  /** why the last attempt failed */
  error?: 'port' | 'timeout' | 'refused' | 'network'
  /** false when this system cannot encrypt: the sign-in then lasts until the app quits */
  remembered: boolean
}

export interface NotionAccount {
  user?: string
  workspace?: string
}

export interface NotionCall {
  callId: string
  /** the conversation a "do not ask again" holds for */
  chat: string
  tool: string
  args: Record<string, unknown>
}

export interface NotionCallResult {
  output: string
  isError: boolean
  /** Notion may have been changed */
  mutated: boolean
  /** names this change for `undo` */
  change?: string
}

export interface NotionUndoResult {
  /** `ask`: the pages were edited since, and that would go too; `pending`: Notion is still at it */
  state: 'done' | 'pending' | 'ask' | 'failed'
  /** some of the changes, such as comments and moves, cannot be taken back */
  partly: boolean
}

export interface NotionApproval extends ChangeView {
  id: string
  chat: string
  /** asked every time, so "do not ask again" is not offered */
  always: boolean
}

export interface NotionPage {
  id: string
  url: string
  title: string
}

export interface NotionSiteState {
  url: string
  title: string
  page: NotionPage | null
  canGoBack: boolean
  canGoForward: boolean
  loading: boolean
  /** the page could not be reached */
  failed: boolean
}

export type NotionSiteCommand = 'back' | 'forward' | 'reload' | 'home' | 'external'
export interface SiteBounds {
  x: number
  y: number
  width: number
  height: number
}

/** what the preload hands the pages, as `window.notionApi` */
export interface NotionApi {
  status(): Promise<NotionStatus>
  /** the same, once the tools are there or it is clear that they will not come soon */
  ready(): Promise<NotionStatus>
  onStatus(handler: (status: NotionStatus) => void): () => void
  connect(): Promise<void>
  cancelConnect(): Promise<void>
  disconnect(): Promise<void>
  call(request: NotionCall): Promise<NotionCallResult>
  cancelCall(callId: string): void
  /** takes back the changes of one answer; `force` once the user accepts losing later edits */
  undo(changes: string[], force: boolean): Promise<NotionUndoResult>
  onApproval(handler: (approval: NotionApproval) => void): () => void
  /** an approval nobody has to answer any more */
  onApprovalGone(handler: (id: string) => void): () => void
  answer(id: string, allow: boolean, remember: boolean): void
  /** whether the AI's account can open this page; null when that could not be found out */
  canRead(pageId: string): Promise<boolean | null>
  openTab(): Promise<void>
  siteState(): Promise<NotionSiteState | null>
  onSiteState(handler: (state: NotionSiteState) => void): () => void
  setSiteBounds(bounds: SiteBounds): void
  siteCommand(command: NotionSiteCommand): void
}

export const NOTION_CHANNELS = {
  status: 'notion:status',
  ready: 'notion:ready',
  statusChanged: 'notion:status-changed',
  connect: 'notion:connect',
  cancelConnect: 'notion:cancel-connect',
  disconnect: 'notion:disconnect',
  call: 'notion:call',
  cancelCall: 'notion:cancel-call',
  undo: 'notion:undo',
  approval: 'notion:approval',
  approvalGone: 'notion:approval-gone',
  answer: 'notion:answer',
  canRead: 'notion:can-read',
  openTab: 'notion:open-tab',
  siteState: 'notion:site-state',
  siteStateChanged: 'notion:site-state-changed',
  siteBounds: 'notion:site-bounds',
  siteCommand: 'notion:site-command',
} as const

/** goes on to the workspace when signed in; the front page is an advertisement */
export const NOTION_HOME = 'https://www.notion.so/login'

export function isNotionUrl(url: string): boolean {
  try {
    const { protocol, hostname } = new URL(url)
    return (
      protocol === 'https:' &&
      ['notion.so', 'notion.com', 'notion.site'].some(
        (host) => hostname === host || hostname.endsWith(`.${host}`),
      )
    )
  } catch {
    return false
  }
}

const ID_AT_END = /([0-9a-f]{32})$/i

/** The page a Notion address shows: the one open on top (`?p=`), else the one in the path. */
export function pageIdFromUrl(url: string): string | null {
  if (!isNotionUrl(url)) return null
  const { pathname, searchParams } = new URL(url)
  const last = pathname.split('/').filter(Boolean).pop() ?? ''
  for (const candidate of [searchParams.get('p') ?? '', last]) {
    const id = ID_AT_END.exec(candidate.replaceAll('-', ''))?.[1]
    if (id) return id.toLowerCase()
  }
  return null
}

import { mkdtemp, stat, writeFile } from 'node:fs/promises'
import { readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, extname, join } from 'node:path'
import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Menu,
  nativeTheme,
  screen,
  systemPreferences,
  type MenuItem,
  type WebContents,
} from 'electron'
import { z } from 'zod'
import { sharedPathGrants } from '@genoffice/electron-utils'
import { getUiLang } from '@genoffice/i18n'
import type { OpenDocumentTab } from '../../shared/tabs-api'
import {
  VOICE_CHANNELS,
  type VoiceAskReply,
  type VoiceEvent,
  type VoiceStatus,
} from '../../shared/voice-api'
import { sanitizeVoicePrefs } from '../../shared/voice-prefs'
import {
  VOICE_SHELL_CHANNELS,
  type VoicePrefs,
  type VoicePrefsState,
} from '../../shared/voice-shell-api'
import { askTab } from '../control-handlers'
import type { McpToolDefinition } from '../mcp/mcp-server'
import { text as liveLine } from '../voice-live/i18n/strings'
import { LIVE_MODEL, tryLiveModel } from '../voice-live/live-session'
import { createLiveVoice, geminiKey, type LiveVoice } from '../voice-live/live-voice'
import { notionPanel } from '../voice-live/notion-panel'
import { ASK_BUTTONS_JS, askPanelJs } from '../voice-live/panel-page'
import type { PanelPort } from '../voice-live/panel-tasks'
import { type Box, firstPlace, resized } from '../voice-live/window-place'
import { shellWindowBackground } from '../window-background'
import { previewAddresses, type VoiceFamily, type VoiceTool } from './voice-agent'
import { isHistoryItem } from './voice-quick'
import { viewTools, type ViewFront } from './voice-view'

/**
 * Experimental voice control: a small window listens, and `voice-live` edits
 * the file in front while the user talks. Here is what it needs of the shell:
 * the window, the tools of the MCP server, and the assistant panels.
 *
 * Nothing else in the shell depends on this module. It stays idle until the
 * experimental switch in Settings is on (or GENOFFICE_VOICE_CONTROL=1): no
 * window, no microphone request, no model call.
 */

export interface VoiceControlDeps {
  /** the MCP tool set, built in process (no server needs to be listening) */
  tools: () => McpToolDefinition[]
  documents: () => Promise<OpenDocumentTab[]>
  parentWindow: () => BrowserWindow | null
  tabContents: (id: string) => WebContents | undefined
  /** the tab in front, whatever its kind */
  activeTab: () => { id: string; kind: string; title: string } | null
  /** the Notion tab when it is in front, which `activeTab` leaves out */
  notionTab: () => { id: string; kind: string; title: string } | null
  showTab: (id: string) => void
  /** raises the GenOffice window over whatever application is in front */
  showWindow: () => void
  /** opens a blank file of a kind that has no MCP session, in a new tab in front */
  newTab: (kind: TabOnlyKind) => void | Promise<void>
  /** the switch in Settings, persisted in app-settings.json */
  enabled: () => boolean
  setEnabled: (on: boolean) => void
  /** GenOffice in front, with the voice control settings open */
  openSettings: () => void
}

const TAB_ONLY_KINDS = ['pdf', 'markdown', 'html', 'whiteboard'] as const
export type TabOnlyKind = (typeof TAB_ONLY_KINDS)[number]
const PANEL_KINDS = new Set(['docs', 'sheets', 'slides', 'pdf', 'markdown', 'html', 'whiteboard'])

let deps: VoiceControlDeps | null = null
let liveVoice: LiveVoice | null = null
let win: BrowserWindow | null = null
let toolCache: McpToolDefinition[] | null = null

function emit(event: VoiceEvent): void {
  if (win && !win.isDestroyed()) win.webContents.send(VOICE_CHANNELS.event, event)
}

function windowOpen(): boolean {
  return Boolean(win && !win.isDestroyed())
}

function tellShellWindowOpen(): void {
  const parent = deps?.parentWindow()
  if (parent && !parent.isDestroyed()) {
    parent.webContents.send(VOICE_SHELL_CHANNELS.windowOpenChanged, windowOpen())
  }
}

function allTools(): McpToolDefinition[] {
  if (!deps) throw new Error('voice control not installed')
  toolCache ??= deps.tools()
  return toolCache
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2)
}

async function callTool(name: string, args: Record<string, unknown>): Promise<string> {
  const tool = allTools().find((entry) => entry.name === name)
  if (!tool) throw new Error(`tool ${name} is not available in this build`)
  const parsed = z.object(tool.inputSchema ?? {}).safeParse(args)
  if (!parsed.success) throw new Error(parsed.error.issues.map((i) => i.message).join('; '))
  return asText(await tool.handler(parsed.data as Record<string, unknown>))
}

async function snapshot(
  family: VoiceFamily,
  document: string,
): Promise<{ text: string; sheet: string }> {
  if (family === 'docs') return { text: await callTool('read_document', { document }), sheet: '' }
  if (family === 'slides') return { text: await callTool('read_deck', { document }), sheet: '' }
  const overview = await callTool('read_sheet', { document })
  let sheet = ''
  let addresses: string[] = []
  try {
    const context = (JSON.parse(overview) as { context?: Record<string, unknown> }).context ?? {}
    sheet = typeof context.sheetName === 'string' ? context.sheetName : ''
    addresses = previewAddresses(typeof context.loadedRange === 'string' ? context.loadedRange : '')
  } catch {
    /* the overview alone still tells the model what is there */
  }
  const cells = addresses.length ? await callTool('read_sheet', { document, addresses }) : ''
  return { text: `Workbook overview:\n${overview}\nCells:\n${cells}`, sheet }
}

const SESSION_FAMILY: Record<VoiceFamily, string> = { docs: 'docx', sheets: 'xlsx', slides: 'pptx' }

const APP_MOUNTED_JS = `Boolean(document.getElementById('root')?.childElementCount)`

/** These kinds have no session to wait on: the tab is ready when its editor is on screen to take a request. */
async function openTab(kind: TabOnlyKind): Promise<void> {
  const before = deps!.activeTab()?.id
  await deps!.newTab(kind)
  const front = deps!.activeTab()
  const contents = front && deps!.tabContents(front.id)
  if (!front || !contents || front.kind !== kind || front.id === before) {
    throw new Error(`the new ${kind} file did not open`)
  }
  for (let tries = 0; tries < 100; tries += 1) {
    if (contents.isDestroyed()) throw new Error(`the new ${kind} file was closed`)
    if (await contents.executeJavaScript(APP_MOUNTED_JS).catch(() => false)) return
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`the new ${kind} file did not finish opening`)
}

const scratch = new Set<string>()
/** a folder for the copy of a document or page a panel is handed: gone when the application quits */
async function scratchDir(): Promise<string> {
  if (!scratch.size) {
    app.once('will-quit', () => {
      for (const dir of scratch) rmSync(dir, { recursive: true, force: true })
    })
  }
  const dir = await mkdtemp(join(tmpdir(), 'genoffice-voice-'))
  scratch.add(dir)
  return dir
}

function showDocumentTool(): VoiceTool {
  return {
    name: 'show_document',
    description:
      'Bring GenOffice to the front. With a title from "Other open documents" that document is shown; without one the tab in front stays.',
    parameters: {
      type: 'object',
      properties: { title: { type: 'string', description: 'its title, as listed' } },
    },
    mutates: true,
    run: async (args) => {
      const wanted = String(args.title ?? '')
        .trim()
        .toLowerCase()
      const front = deps!.activeTab()
      // the application's own name is not a document's
      if (
        !wanted ||
        wanted === 'GenOffice'.toLowerCase() ||
        front?.title.toLowerCase() === wanted
      ) {
        deps!.showWindow()
        return JSON.stringify({ summary: `Showing ${front?.title || 'GenOffice'}` })
      }
      const tabs = await deps!.documents()
      const tab =
        tabs.find((entry) => entry.title.toLowerCase() === wanted) ??
        tabs.find((entry) => entry.title.toLowerCase().includes(wanted))
      if (!tab) throw new Error(`no open document is called "${String(args.title)}"`)
      deps!.showTab(tab.id)
      deps!.showWindow()
      return JSON.stringify({ summary: `Showing ${tab.title}` })
    },
  }
}

/** A new file of a kind, in a tab of its own in front. */
async function newFile(kind: string): Promise<void> {
  const tabOnly = TAB_ONLY_KINDS.find((one) => one === kind)
  const family = SESSION_FAMILY[kind as VoiceFamily]
  if (tabOnly) await openTab(tabOnly)
  else if (family) await callTool('create_session', { family })
  else {
    const kinds = [...Object.keys(SESSION_FAMILY), ...TAB_ONLY_KINDS]
    throw new Error(`kind must be one of ${kinds.join(', ')}`)
  }
}

interface PanelQuestion {
  progress: string
  question: string
  description: string
  multi: boolean
  options: string[]
}

const READ_QUESTION_JS = `(() => {
  const card = document.querySelector('.ai-clarify-card')
  if (!card) return null
  const text = (selector) => card.querySelector(selector)?.textContent?.trim() ?? ''
  return {
    progress: text('.ai-clarify-head-progress'),
    question: text('.ai-clarify-label'),
    description: text('.ai-clarify-desc'),
    multi: Boolean(card.querySelector('.ai-clarify-multi-badge')),
    options: [...card.querySelectorAll('.ai-clarify-opt-label')].map((el) => el.textContent.trim()),
  }
})()`

const answerQuestionJs = (answer: {
  choices: string[]
  other: string
  skip: boolean
}): string => `(async () => {
  const answer = ${JSON.stringify(answer)}
  const card = document.querySelector('.ai-clarify-card')
  if (!card) return 'no question is showing'
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  if (answer.skip) return card.querySelector('.ai-clarify-skip')?.click(), 'skipped'
  const before = card.querySelector('.ai-clarify-label')?.textContent
  const missing = []
  for (const choice of answer.choices) {
    const option = [...card.querySelectorAll('.ai-clarify-opt')].find(
      (el) => el.querySelector('.ai-clarify-opt-label')?.textContent.trim() === choice,
    )
    if (!option) missing.push(choice)
    else if (option.getAttribute('aria-checked') !== 'true') option.click()
  }
  if (missing.length) return 'not an option: ' + missing.join(', ')
  if (answer.other) {
    const input = card.querySelector('.ai-clarify-other')
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, answer.other)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  await pause(700)
  // a single choice moves on by itself; several choices, typed text and the last question wait for a button
  const still = document.querySelector('.ai-clarify-card')
  if (still && still.querySelector('.ai-clarify-label')?.textContent === before) {
    const button =
      still.querySelector('.ai-clarify-next') ?? still.querySelector('.ai-clarify-submit:not([disabled])')
    button?.click()
    await pause(500)
  }
  return 'answered'
})()`

/** the plan a page request shows before it builds: taken as proposed, like a skipped question */
const ACCEPT_PLAN_JS = `(() => {
  const go = document.querySelector('.brief-form .brief-actions .brief-btn.primary:not([disabled])')
  go?.click()
  return Boolean(go)
})()`

async function panelQuestion(contents: WebContents | undefined): Promise<PanelQuestion | null> {
  if (!contents || contents.isDestroyed()) return null
  return (await contents
    .executeJavaScript(READ_QUESTION_JS)
    .catch(() => null)) as PanelQuestion | null
}

function describeQuestion(q: PanelQuestion): string {
  return [
    `${q.question} (${q.progress})${q.multi ? ' [several may be chosen]' : ''}`,
    q.description,
    ...q.options.map((option, index) => `${index + 1}. ${option}`),
  ]
    .filter(Boolean)
    .join('\n')
}

const MENU_BLOCKED_ROLES = new Set([
  'quit',
  'close',
  'hide',
  'hideothers',
  'unhide',
  'minimize',
  'zoom',
  'front',
  'about',
  'services',
  'togglefullscreen',
  'toggledevtools',
  'reload',
  'forcereload',
])
const MENU_BLOCKED_TOP_ROLES = new Set(['appmenu', 'windowmenu', 'window', 'help', 'services'])
const MENU_BLOCKED_KEYS = /^(?:shift\+)?(?:cmdorctrl|cmd|command|ctrl|control)\+[qw]$/i

/** What the menu bar of the tab in front offers, by path: the same list for every kind of document. */
function menuCommands(): Array<{ path: string; item: MenuItem }> {
  const out: Array<{ path: string; item: MenuItem }> = []
  const walk = (items: MenuItem[], trail: string[]): void => {
    for (const item of items) {
      if (!item.visible || item.type === 'separator' || !item.label) continue
      const path = [...trail, item.label.replace(/&/g, '')]
      if (item.submenu) walk(item.submenu.items, path)
      else if (
        item.enabled &&
        !MENU_BLOCKED_ROLES.has((item.role ?? '').toLowerCase()) &&
        !MENU_BLOCKED_KEYS.test(item.accelerator ?? '')
      )
        out.push({ path: path.join(' > '), item })
    }
  }
  const top = Menu.getApplicationMenu()?.items ?? []
  top.forEach((menu) => {
    const role = (menu.role ?? '').toLowerCase()
    if (!menu.submenu || MENU_BLOCKED_TOP_ROLES.has(role)) return
    walk(menu.submenu.items, [menu.label.replace(/&/g, '')])
  })
  return out
}

interface Attachment {
  path: string
  name: string
  ext: string
  sizeBytes: number
  /** the tab whose unsaved changes have to be written to the file before it goes along */
  unsavedTab?: string
  /** they were */
  saved?: boolean
}

const LIVE_READ_KINDS = new Set(['docs', 'slides'])

function toolText(raw: string, key: string): string {
  try {
    const value = (JSON.parse(raw) as Record<string, unknown>)[key]
    return typeof value === 'string' ? value : asText(value ?? raw)
  } catch {
    return raw
  }
}

async function liveText(tool: string, args: Record<string, unknown>): Promise<string> {
  const raw = await callTool(tool, args)
  return toolText(toolText(raw, 'content'), 'text')
}

/** read_document clips long blocks to a preview; read_blocks pages through the full text. */
async function wholeDocument(document: string): Promise<string | null> {
  const count = Number(/has (\d+) blocks?/.exec(await callTool('read_document', { document }))?.[1])
  if (!count) return null
  let html = ''
  let offset = 0
  for (let page = 0; page < 60; page++) {
    const slice = toolText(
      await callTool('read_blocks', {
        startBlockIndex: 0,
        endBlockIndex: count - 1,
        offset,
        document,
      }),
      'text',
    )
    const more =
      /\n…\(truncated: \d+ characters in total, call read_blocks again with offset=(\d+) to continue\)$/.exec(
        slice,
      )
    html += more ? slice.slice(0, more.index) : slice
    if (!more) return html
    offset = Number(more[1])
  }
  return html
}

/** The document as it is now: the file when it is saved, a text copy of the live tab otherwise. */
async function attachmentOf(title: string, fallbackId?: string): Promise<Attachment> {
  const wanted = title.trim().toLowerCase()
  const tabs = await deps!.documents()
  const tab =
    tabs.find((entry) => entry.title.toLowerCase() === wanted) ??
    tabs.find((entry) => entry.title.toLowerCase().includes(wanted)) ??
    (wanted ? undefined : tabs.find((entry) => entry.id === fallbackId))
  if (!tab) {
    const open = tabs.map((entry) => `"${entry.title}"`).join(', ')
    throw new Error(`no open document is called "${title}". Open now: ${open || 'none'}`)
  }
  let path = tab.filePath
  // a workbook's live copy is its overview, no cells: its edits reach the panel through the file,
  // written once the hand-over is known to go ahead (a macro workbook is not saved in place)
  const unsaved = Boolean(path && tab.dirty && tab.kind === 'sheets' && /\.xlsx$/i.test(path))
  if (!path || (tab.dirty && !unsaved)) {
    if (LIVE_READ_KINDS.has(tab.kind)) {
      const dir = await scratchDir()
      const stem = tab.title.replace(/[\\/:]/g, '_').replace(/\.[a-z0-9]+$/i, '')
      const whole = tab.kind === 'docs' ? await wholeDocument(tab.id) : null
      path = join(dir, `${stem}.${whole === null ? 'txt' : 'html'}`)
      await writeFile(
        path,
        whole ?? (await liveText('open_documents', { action: 'read', target: tab.id })),
      )
    } else {
      throw new Error(
        `"${tab.title}" has unsaved changes that cannot be passed on: ask the user to save it first`,
      )
    }
  }
  return {
    path,
    name: basename(path),
    ext: extname(path).slice(1).toLowerCase(),
    sizeBytes: (await stat(path)).size,
    ...(unsaved ? { unsavedTab: tab.id } : {}),
  }
}

/** a document that is open answers at once: the wait is for one whose page is still coming up */
const VIEW_READY_MS = 3000

function viewFront(): ViewFront | null {
  const tab = deps!.activeTab()
  const contents = tab ? deps!.tabContents(tab.id) : undefined
  if (!tab || !contents || contents.isDestroyed()) return null
  return { kind: tab.kind, ask: (request) => askTab(contents, request, VIEW_READY_MS) }
}

const PRESS_STOP_JS = `(() => {
  const stop = document.querySelector('.ai-stop-btn')
  stop?.click()
  return Boolean(stop)
})()`

/** The roll-back action of the newest request that has one, or the one that puts it back in. */
async function pressRollback(contents: WebContents | undefined, back: boolean): Promise<boolean> {
  if (!contents || contents.isDestroyed()) return false
  return Boolean(
    await contents
      .executeJavaScript(
        `(() => {
          const buttons = [...document.querySelectorAll(${JSON.stringify(ROLLBACK_BUTTON)})]
          const button = buttons.filter((el) => Boolean(el.querySelector('g[transform]')) === ${back}).at(-1)
          button?.click()
          return Boolean(button)
        })()`,
      )
      .catch(() => false),
  )
}
/** told from other actions in its place by its dial */
const ROLLBACK_BUTTON = '.ai-rollback-btn:not([disabled]):has(path[d^="M3.75 12a8.25"])'

const PANEL_LOOK_JS = `(() => {
  if (!document.querySelector('.ai-composer, .ai-clarify-card')) return null
  const errors = [...document.querySelectorAll('.ai-msg-error')]
  const answers = [...document.querySelectorAll('.ai-msg-assistant')]
  const words = (el) => {
    const copy = el?.cloneNode(true)
    copy?.querySelectorAll('.ai-msg-toolbar, button').forEach((part) => part.remove())
    return (copy?.textContent ?? '').trim().slice(-300)
  }
  return {
    busy: Boolean(document.querySelector('.ai-stop-btn')),
    rollbacks: [...document.querySelectorAll(${JSON.stringify(ROLLBACK_BUTTON)})]
      .filter((el) => !el.querySelector('g[transform]')).length,
    errors: errors.length,
    error: words(errors.at(-1)),
    answer: words(answers.at(-1)),
  }
})()`

/** The assistant panel of an open file, for live voice. */
function livePanel(id: string): PanelPort | null {
  const contents = deps!.tabContents(id)
  if (!contents || contents.isDestroyed()) return null
  const run = (script: string): Promise<unknown> =>
    contents.isDestroyed()
      ? Promise.resolve(null)
      : contents.executeJavaScript(script).catch(() => null)
  const gone = () => contents.isDestroyed()
  if (deps!.notionTab()?.id === id) return notionPanel({ gone, run })
  return {
    gone,
    send: async (request, attach) => {
      const kind = (await deps!.documents()).find((tab) => tab.id === id)?.kind ?? ''
      const attaches = ATTACH_KINDS.has(kind)
      if (attach && !attaches) throw new Error(await notCarried(attach, id))
      const file = attach ? await attachmentOf(attach) : null
      if (file?.unsavedTab) {
        const result = await callTool('open_documents', { action: 'save', target: file.unsavedTab })
        if (toolText(result, 'savedTo') !== file.path)
          throw new Error(`${file.name} could not be saved to its own file`)
        file.sizeBytes = (await stat(file.path)).size
      }
      if (file) sharedPathGrants().grant(contents.id, [file.path])
      const detail = attaches ? { text: request, attachments: file ? [file] : [] } : request
      await contents.executeJavaScript(askPanelJs(detail))
    },
    look: () => run(PANEL_LOOK_JS) as ReturnType<PanelPort['look']>,
    question: async () => {
      const q = await panelQuestion(contents)
      if (!q) return null
      const buttons = (await run(ASK_BUTTONS_JS)) as { yes: string; no: string } | null
      return {
        key: `${q.progress}|${q.question}`,
        text: describeQuestion(q),
        approval: false,
        title: q.question,
        lines: q.description ? [{ sign: ' ', text: q.description }] : [],
        options: q.options,
        multi: q.multi,
        yes: buttons?.yes ?? '',
        no: buttons?.no ?? '',
      }
    },
    answer: async (key, { yes, choices, other }) => {
      const now = key ? await panelQuestion(contents) : null
      if (key && `${now?.progress}|${now?.question}` !== key) return 'that question no longer waits'
      return String(await run(answerQuestionJs({ choices, other, skip: !yes })))
    },
    skipQuestion: async () => {
      await run(answerQuestionJs({ choices: [], other: '', skip: true }))
    },
    acceptPlan: async () => {
      await run(ACCEPT_PLAN_JS)
    },
    pressStop: async () => {
      await run(PRESS_STOP_JS)
    },
    rollBack: () => pressRollback(contents, false),
  }
}

/** A whiteboard has no menu of its own: its buttons, told apart by the keys they show. */
const boardHistoryJs = (command: 'undo' | 'redo'): string => `(() => {
  const button = [...document.querySelectorAll('button[data-tip-kbd]:not([disabled])')].find((el) =>
    /^(Shift\\+|\u21e7)?(Ctrl\\+|\u2318)(Shift\\+|\u21e7)?Z$/.test(el.dataset.tipKbd) &&
    /Shift|\u21e7/.test(el.dataset.tipKbd) === ${command === 'redo'})
  button?.click()
  return Boolean(button)
})()`

/** Undo or redo of the file in front, by its own menu item. */
async function runHistory(command: 'undo' | 'redo'): Promise<void> {
  const tab = deps!.activeTab()
  const contents = tab ? deps!.tabContents(tab.id) : undefined
  const main = deps!.parentWindow()
  const item = menuCommands().find((entry) => isHistoryItem(entry.item, command))?.item
  const nothing = liveLine(command === 'undo' ? 'nothingToUndo' : 'nothingToRedo')
  if (tab?.kind === 'whiteboard' && contents && !contents.isDestroyed()) {
    if (!(await contents.executeJavaScript(boardHistoryJs(command)))) throw new Error(nothing)
    return
  }
  if (!contents || contents.isDestroyed() || !main || main.isDestroyed() || !item) {
    throw new Error(nothing)
  }
  item.click({ triggeredByAccelerator: false } as Electron.KeyboardEvent, main, contents)
}

/** panels that take files along with a request */
const ATTACH_KINDS = new Set(['docs', 'sheets', 'slides'])

/** Why a panel that takes no files does not get this document, as the next step to take. */
async function notCarried(title: string, frontId: string): Promise<string> {
  const wanted = title.trim().toLowerCase()
  const tabs = (await deps!.documents()).filter((entry) => entry.id !== frontId)
  const tab =
    tabs.find((entry) => entry.title.toLowerCase() === wanted) ??
    tabs.find((entry) => entry.title.toLowerCase().includes(wanted))
  return tab && (tab.dirty || !tab.filePath)
    ? `"${tab.title}" has unsaved changes, which this panel cannot read: do nothing more and say that it has to be saved first`
    : 'this panel takes no attached document: hand over again without attach, naming the document by its title in the prompt'
}

async function systemMicAllowed(): Promise<boolean> {
  if (process.platform !== 'darwin' && process.platform !== 'win32') return true
  const access = systemPreferences.getMediaAccessStatus('microphone')
  // Windows has one switch for all desktop apps and nothing to ask
  return process.platform === 'win32'
    ? access !== 'denied'
    : access === 'granted' || (await systemPreferences.askForMediaAccess('microphone'))
}

let storedPrefs: VoicePrefs | null = null
let boundShortcut = ''
const prefsPath = (): string => join(app.getPath('userData'), 'voice-preferences.json')

function voicePrefs(): VoicePrefs {
  if (!storedPrefs) {
    let raw: unknown = null
    try {
      raw = JSON.parse(readFileSync(prefsPath(), 'utf8'))
    } catch {
      /* no file yet: the defaults */
    }
    storedPrefs = sanitizeVoicePrefs(raw)
  }
  return storedPrefs
}

const prefsState = (): VoicePrefsState => ({
  ...voicePrefs(),
  shortcutBound: boundShortcut === voicePrefs().shortcut,
  keyElsewhere: geminiKey(aiSettingsFile()) !== '',
})

function saveVoicePrefs(change: unknown): void {
  const given = (change && typeof change === 'object' ? change : {}) as Record<string, unknown>
  const prefs = sanitizeVoicePrefs({ ...voicePrefs(), ...given })
  writeFileSync(prefsPath(), JSON.stringify(prefs, null, 2) + '\n', { mode: 0o600 })
  storedPrefs = prefs
  bindSummon()
  const parent = deps?.parentWindow()
  if (parent && !parent.isDestroyed()) {
    parent.webContents.send(VOICE_SHELL_CHANNELS.prefsChanged, prefsState())
  }
}

function aiSettingsFile(): unknown {
  try {
    return JSON.parse(readFileSync(join(app.getPath('userData'), 'ai-settings.json'), 'utf8'))
  } catch {
    /* no file yet: the defaults decide */
    return {}
  }
}

function isEnabled(): boolean {
  return process.env.GENOFFICE_VOICE_CONTROL === '1' || Boolean(deps?.enabled())
}

function requireEnabled(): boolean {
  return isEnabled() && Boolean(win && !win.isDestroyed())
}

/** The key set for voice itself; else one that Gemini has under AI Model. */
const voiceKey = (): string => voicePrefs().apiKey || geminiKey(aiSettingsFile())

async function status(): Promise<VoiceStatus> {
  const front = deps?.activeTab() ?? deps?.notionTab()
  return { ready: voiceKey() !== '', document: front?.title ?? null }
}

function registerIpc(live: LiveVoice): void {
  ipcMain.handle(VOICE_CHANNELS.status, () => status())
  ipcMain.handle(VOICE_CHANNELS.micAccess, () => requireEnabled() && systemMicAllowed())
  ipcMain.on(VOICE_CHANNELS.liveStart, () => {
    if (requireEnabled()) live.start()
  })
  ipcMain.on(VOICE_CHANNELS.liveFrame, (_event, pcm: ArrayBuffer) => live.frame(pcm))
  ipcMain.on(VOICE_CHANNELS.liveStop, () => live.stop())
  ipcMain.handle(VOICE_CHANNELS.layout, (_event, height: unknown) => {
    if (typeof height === 'number' && height > 0) layoutWindow(height)
  })
  ipcMain.on(VOICE_CHANNELS.reply, (event, key: unknown, reply: unknown) => {
    // an answer allows a change: it comes from the voice window alone
    if (!win || win.isDestroyed() || event.sender !== win.webContents) return
    const { yes, choices, other } = (reply ?? {}) as Partial<VoiceAskReply>
    if (typeof key !== 'string' || !key) return
    live.reply(key, {
      yes: yes === true,
      choices: Array.isArray(choices) ? choices.map(String) : [],
      other: typeof other === 'string' ? other : '',
    })
  })
  ipcMain.on(VOICE_CHANNELS.listening, (_event, on: unknown) => tellShellListening(on === true))
  ipcMain.on(VOICE_CHANNELS.text, (_event, text: unknown) => {
    if (typeof text === 'string' && text.trim() && requireEnabled()) live.text(text.trim())
  })
  ipcMain.on(VOICE_CHANNELS.stop, () => live.cancel())
  ipcMain.on(VOICE_CHANNELS.reset, () => live.reset())
  ipcMain.on(VOICE_CHANNELS.openSettings, () => {
    if (requireEnabled()) deps?.openSettings()
  })
  ipcMain.handle(VOICE_SHELL_CHANNELS.getEnabled, () => isEnabled())
  ipcMain.handle(VOICE_SHELL_CHANNELS.setEnabled, (_event, on: unknown) => {
    deps?.setEnabled(on === true)
    bindSummon()
    if (!isEnabled()) win?.close()
    else if (on === true && !windowOpen()) openWindow()
    const parent = deps?.parentWindow()
    if (parent && !parent.isDestroyed()) {
      parent.webContents.send(VOICE_SHELL_CHANNELS.enabledChanged, isEnabled())
    }
    return isEnabled()
  })
  ipcMain.handle(VOICE_SHELL_CHANNELS.getWindowOpen, () => windowOpen())
  ipcMain.handle(VOICE_SHELL_CHANNELS.getPrefs, () => prefsState())
  ipcMain.handle(VOICE_SHELL_CHANNELS.setPrefs, (_event, change: unknown) => {
    saveVoicePrefs(change)
    return prefsState()
  })
  ipcMain.handle(VOICE_SHELL_CHANNELS.testModel, (_event, given: unknown) => {
    const { apiKey, model } = sanitizeVoicePrefs(given)
    return tryLiveModel(apiKey || voiceKey(), model || LIVE_MODEL)
  })
  ipcMain.on(VOICE_SHELL_CHANNELS.showWindow, () => {
    if (!isEnabled()) return
    if (win && !win.isDestroyed()) win.show()
    else openWindow()
  })
}

/** Brings the voice window forward from any application, ready to type into. */
function bindSummon(): void {
  if (boundShortcut) globalShortcut.unregister(boundShortcut)
  boundShortcut = ''
  if (!isEnabled()) return
  const { shortcut } = voicePrefs()
  let bound = false
  try {
    bound = globalShortcut.register(shortcut, () => {
      if (!win || win.isDestroyed()) return openWindow(true)
      win.show()
      win.focus()
      emit({ type: 'open' })
    })
  } catch {
    /* a key this system has no name for: reported as not bound */
  }
  if (bound) boundShortcut = shortcut
}

/** the bar as it stood before it grew */
let barPlace: Box | null = null

function layoutWindow(height: number): void {
  if (!win || win.isDestroyed()) return
  const now = win.getBounds()
  const area = screen.getDisplayMatching(now).workArea
  const next = resized(now, barPlace, height, area)
  barPlace = next.bar
  if (next.box.height !== now.height) win.setBounds(next.box)
  // the shadow of a see-through window is not drawn again by itself
  if (process.platform === 'darwin') win.invalidateShadow()
}

function tellShellListening(on: boolean): void {
  const parent = deps?.parentWindow()
  if (parent && !parent.isDestroyed()) {
    parent.webContents.send(VOICE_SHELL_CHANNELS.listeningChanged, on)
  }
}

function openWindow(focused = false): void {
  const parent = deps?.parentWindow()
  const area = (
    parent && !parent.isDestroyed()
      ? screen.getDisplayMatching(parent.getBounds())
      : screen.getPrimaryDisplay()
  ).workArea
  const app = parent && !parent.isDestroyed() ? parent.getBounds() : area
  // Linux may have no compositor: the corners are filled there
  const clear = process.platform !== 'linux'
  barPlace = firstPlace(app, area, false)
  win = new BrowserWindow({
    ...firstPlace(app, area, focused),
    alwaysOnTop: true,
    // macOS lets only a panel stand over a full-screen window
    ...(process.platform === 'darwin' ? { type: 'panel' } : {}),
    frame: false,
    transparent: clear,
    acceptFirstMouse: true,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    show: false,
    title: 'Voice control (experimental)',
    ...(clear ? {} : { backgroundColor: shellWindowBackground(nativeTheme.shouldUseDarkColors) }),
    webPreferences: {
      preload: join(__dirname, '../preload/voice.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  if (process.platform === 'darwin') {
    // a full-screen window is a Space of its own: the bar is in every one, so it is over that
    // window too, and bringing it forward never leads away from the document
    win.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true,
      // else the application leaves the Dock for a moment
      skipTransformProcessType: true,
    })
  } else {
    win.removeMenu()
    // each time the application menu is set, Windows and Linux hang it on every window again,
    // bar and shortcuts: this window takes none
    win.setMenu = () => {}
  }
  win.once('ready-to-show', () => (focused ? win?.show() : win?.showInactive()))
  tellShellWindowOpen()
  win.on('closed', () => {
    win = null
    liveVoice?.stop()
    tellShellWindowOpen()
    tellShellListening(false)
  })
  if (process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(
      `${process.env.ELECTRON_RENDERER_URL}/voice.html?lang=${getUiLang()}&open=${focused ? 1 : 0}`,
    )
  } else {
    void win.loadFile(join(__dirname, '../renderer/voice.html'), {
      query: { lang: getUiLang(), open: focused ? '1' : '0' },
    })
  }
}

/** Call once, after the MCP runtime is configured and the shell window exists. */
export function installVoiceControl(runtime: VoiceControlDeps): void {
  if (deps) return
  deps = runtime
  liveVoice = createLiveVoice({
    key: voiceKey,
    model: () => voicePrefs().model || LIVE_MODEL,
    emit,
    front: () => {
      const tab = runtime.activeTab() ?? runtime.notionTab()
      return tab && (PANEL_KINDS.has(tab.kind) || tab.kind === 'notion')
        ? { id: tab.id, kind: tab.kind, title: tab.title }
        : null
    },
    titles: async () => (await runtime.documents()).map((tab) => tab.title),
    panel: livePanel,
    call: callTool,
    read: async (kind, id) =>
      kind === 'whiteboard'
        ? { text: await callTool('read_whiteboard', { document: id }), sheet: '' }
        : snapshot(kind as VoiceFamily, id),
    viewTools: () => [...viewTools(viewFront), showDocumentTool()],
    newFile,
    history: runHistory,
    reapply: (id) => pressRollback(runtime.tabContents(id), true),
  })
  registerIpc(liveVoice)
  bindSummon()
  // the env switch is for scripted runs, which expect the window without a click
  if (process.env.GENOFFICE_VOICE_CONTROL === '1') openWindow()
}

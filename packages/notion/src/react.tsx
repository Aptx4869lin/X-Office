import { useEffect, useRef, useState } from 'react'
import type { ReactElement, ReactNode } from 'react'
import type { AgentToolCall } from '@genoffice/agent-core'
import { createI18n, type Lang, type Params } from '@genoffice/i18n'
import { PaneResizer, usePaneWidth } from '@genoffice/ui'
import {
  decide,
  type NotionApi,
  type NotionApproval,
  type NotionPage,
  type NotionSiteState,
  type NotionStatus,
  type NotionUndoResult,
} from './index'
import { notionStrings, type NotionStrings } from './strings'
import './notion.css'

export { NotionThreads } from './threads'

const translate = createI18n(notionStrings)
type T = (key: keyof NotionStrings, params?: Params) => string
const textsOf =
  (lang: Lang): T =>
  (key, params) =>
    translate(lang, key, params)

const CALLBACK_PORT = 38463
const ERRORS = {
  port: 'errPort',
  timeout: 'errTimeout',
  refused: 'errRefused',
  network: 'errNetwork',
} as const

export function useNotionStatus(api: NotionApi | undefined): NotionStatus | null {
  const [status, setStatus] = useState<NotionStatus | null>(null)
  useEffect(() => {
    if (!api) return
    const off = api.onStatus(setStatus)
    void api.status().then(setStatus, () => undefined)
    return off
  }, [api])
  return status
}

const accountOf = ({ account }: NotionStatus): string =>
  [account?.user, account?.workspace].filter(Boolean).join(' · ') || 'Notion'

/** why the AI cannot use Notion, or what it is waiting for */
const problemOf = (t: T, { phase, error }: NotionStatus): string =>
  phase === 'connecting' || phase === 'expired'
    ? t(phase)
    : error
      ? t(ERRORS[error], { port: CALLBACK_PORT })
      : ''

/** Over the message box: the page a question is about. */
export function NotionPageChip({ lang, api }: { lang: Lang; api: NotionApi }): ReactElement | null {
  const [page, setPage] = useState<NotionPage | null>(null)
  useEffect(() => {
    const show = (site: NotionSiteState | null): void => setPage(site?.page ?? null)
    const off = api.onSiteState(show)
    void api.siteState().then(show, () => undefined)
    return off
  }, [api])
  if (!page) return null
  return (
    <div className="ntn-page" title={page.title}>
      <Icon d="M7 3.5h7l4 4v13H7zM14 3.5v4h4M10 12h5M10 15.5h5" size={14} />
      <span>{textsOf(lang)('thisPage', { title: page.title })}</span>
    </div>
  )
}

/** The Notion part of Settings › Integrations. */
export function NotionSettings({ lang, api }: { lang: Lang; api: NotionApi }): ReactElement {
  const t = textsOf(lang)
  const status = useNotionStatus(api)
  const phase = status?.phase ?? 'disconnected'
  const connected = phase === 'connected'
  const note = !status
    ? ''
    : connected
      ? t('connectedAs', { account: accountOf(status) })
      : problemOf(t, status)
  return (
    <section className="ntn-settings" aria-label="Notion">
      <h4>
        <NotionMark />
        Notion
      </h4>
      <p>{t('desc')}</p>
      {note && (
        <p className={`ntn-note ntn-${status?.error ? 'error' : phase}`} role="status">
          {note}
        </p>
      )}
      {connected && !status?.remembered && <p>{t('notRemembered')}</p>}
      <div className="ntn-row">
        {phase === 'connecting' ? (
          <button type="button" className="ntn-btn" onClick={() => void api.cancelConnect()}>
            {t('cancel')}
          </button>
        ) : connected ? (
          <button type="button" className="ntn-btn" onClick={() => void api.disconnect()}>
            {t('disconnect')}
          </button>
        ) : (
          <button
            type="button"
            className="ntn-btn ntn-primary"
            disabled={!status}
            onClick={() => void api.connect()}
          >
            {t(phase === 'expired' ? 'reconnect' : 'connect')}
          </button>
        )}
        <button type="button" className="ntn-btn" onClick={() => void api.openTab()}>
          {t('openTab')}
        </button>
      </div>
    </section>
  )
}

function ApprovalCard({
  t,
  approval,
  onAnswer,
}: {
  t: T
  approval: NotionApproval
  onAnswer: (allow: boolean, remember: boolean) => void
}): ReactElement {
  const [remember, setRemember] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // returns a promise in newer Chromium, which React would take for a cleanup
    void ref.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  const { action, targets, lines, always } = approval
  return (
    <div className="ntn-card" role="group" aria-label={t('allow')} ref={ref}>
      <b>
        {t(action, {
          page: targets.length > 1 ? t('items', { n: targets.length }) : (targets[0] ?? 'Notion'),
        })}
      </b>
      {targets.length > 1 && (
        <ul>
          {targets.map((target, i) => (
            <li key={i}>{target}</li>
          ))}
        </ul>
      )}
      {lines.length > 0 && (
        <div className="ntn-lines" tabIndex={0}>
          {lines.map(({ sign, text }, i) => (
            <div key={i} className={sign === '+' ? 'ntn-add' : sign === '-' ? 'ntn-cut' : ''}>
              <span aria-hidden="true">{sign}</span>
              <span>{text}</span>
            </div>
          ))}
        </div>
      )}
      {action === 'delete' && <p>{t('deleteNote')}</p>}
      {!always && (
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          {t('remember')}
        </label>
      )}
      <div className="ntn-row">
        <button
          type="button"
          className={`ntn-btn ntn-primary${action === 'delete' ? ' ntn-danger' : ''}`}
          onClick={() => onAnswer(true, remember)}
        >
          {t('allow')}
        </button>
        <button type="button" className="ntn-btn" onClick={() => onAnswer(false, false)}>
          {t('deny')}
        </button>
      </div>
    </div>
  )
}

/** The changes waiting for the user's word, in the conversation that asks for them. */
export function NotionApprovals({
  lang,
  api,
}: {
  lang: Lang
  api: NotionApi
}): ReactElement | null {
  const t = textsOf(lang)
  const [waiting, setWaiting] = useState<NotionApproval[]>([])
  useEffect(() => {
    const off = [
      api.onApproval((approval) => setWaiting((prev) => [...prev, approval])),
      api.onApprovalGone((id) => setWaiting((prev) => prev.filter((a) => a.id !== id))),
    ]
    return () => off.forEach((stop) => stop())
  }, [api])
  return waiting.length === 0 ? null : (
    <>
      {waiting.map((approval) => (
        <ApprovalCard
          key={approval.id}
          t={t}
          approval={approval}
          onAnswer={(allow, remember) => api.answer(approval.id, allow, remember)}
        />
      ))}
    </>
  )
}

/** Under an answer that changed Notion: takes back all that it changed. */
export function NotionUndoButton({
  lang,
  api,
  changes,
  disabled,
  onUndone,
}: {
  lang: Lang
  api: NotionApi
  changes: string[]
  disabled: boolean
  onUndone: () => void
}): ReactElement {
  const t = textsOf(lang)
  const [state, setState] = useState<'idle' | 'busy' | NotionUndoResult['state']>('idle')
  const [partly, setPartly] = useState(false)
  const run = async (force: boolean): Promise<void> => {
    setState('busy')
    const result = await api
      .undo(changes, force)
      .catch((): NotionUndoResult => ({ state: 'failed', partly: false }))
    setState(result.state)
    setPartly(result.partly)
    if (result.state === 'done' || result.state === 'pending') onUndone()
  }
  if (state === 'ask')
    return (
      <div className="ntn-undo ntn-undo-ask" role="alert">
        <p>
          {t('undoAsk')} <strong>{t('undoLoss')}</strong>
        </p>
        <button type="button" disabled={disabled} onClick={() => void run(true)}>
          {t('undoAnyway')}
        </button>
        <button type="button" onClick={() => setState('idle')}>
          {t('cancel')}
        </button>
      </div>
    )
  const over = state === 'done' || state === 'pending'
  return (
    <div className="ntn-undo" role="status">
      {over ? (
        <span>{t(state === 'done' ? 'undoDone' : 'undoPending')}</span>
      ) : (
        <button
          type="button"
          disabled={disabled || state === 'busy'}
          onClick={() => void run(false)}
        >
          <Icon d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" size={13} flip />
          {t(state === 'busy' ? 'undoBusy' : 'undo')}
        </button>
      )}
      {state === 'failed' && <p className="ntn-undo-failed">{t('undoFailed')}</p>}
      {partly && state !== 'busy' && <p>{t('undoPartly')}</p>}
    </div>
  )
}

/** Shown in an empty conversation beside Notion. */
export const NotionIntro = ({ lang }: { lang: Lang }): ReactElement => (
  <p className="ntn-intro">{textsOf(lang)('intro')}</p>
)

export const notionPlaceholder = (lang: Lang): string => textsOf(lang)('placeholder')

export const notionToolLabel = (lang: Lang, call: AgentToolCall): string =>
  textsOf(lang)(decide(call.name, call.input) === 'run' ? 'toolRead' : 'toolChange')

const SETTLE_MS = 1200

/** false when the AI's account cannot open the page that is shown */
function useReadable(api: NotionApi, status: NotionStatus | null, page: NotionPage | null) {
  const [answer, setAnswer] = useState<{ key: string; readable: boolean | null } | null>(null)
  const known = useRef(new Map<string, boolean>())
  const id = page?.id
  const ready = status?.phase === 'connected' && status.tools.length > 0
  const key = id && ready ? `${id} ${accountOf(status)}` : ''
  useEffect(() => {
    if (!id || !key) return
    const before = known.current.get(key)
    if (before !== undefined) {
      setAnswer({ key, readable: before })
      return
    }
    const timer = setTimeout(
      () =>
        void api.canRead(id).then(
          (readable) => {
            if (readable !== null) known.current.set(key, readable)
            setAnswer({ key, readable })
          },
          () => undefined,
        ),
      SETTLE_MS,
    )
    return () => clearTimeout(timer)
  }, [api, id, key])
  return !(answer && answer.key === key && answer.readable === false)
}

const PANEL_KEY = 'notion-ai-hidden'
const hiddenBefore = (): boolean => {
  try {
    return localStorage.getItem(PANEL_KEY) === '1'
  } catch {
    return false
  }
}

/**
 * The Notion tab: a toolbar, the room Notion's own web app is laid over by the
 * main process, and the AI panel beside it.
 */
export function NotionTab({
  lang,
  api,
  onPage,
  children,
}: {
  lang: Lang
  api: NotionApi
  /** the page the AI should take for "this page" */
  onPage: (page: NotionPage | null) => void
  children: ReactNode
}): ReactElement {
  const t = textsOf(lang)
  const status = useNotionStatus(api)
  const [site, setSite] = useState<NotionSiteState | null>(null)
  const [hidden, setHidden] = useState(hiddenBefore)
  const [width, setWidth] = usePaneWidth('notion-ai-width')
  const room = useRef<HTMLDivElement>(null)
  const failed = site?.failed === true
  const page = site?.page ?? null
  const readable = useReadable(api, status, page)

  useEffect(() => {
    const off = api.onSiteState(setSite)
    void api.siteState().then(setSite, () => undefined)
    return off
  }, [api])
  useEffect(() => onPage(page), [onPage, page])
  useEffect(() => {
    const element = room.current
    if (!element) return
    const place = (): void => {
      const { x, y, width: w, height } = element.getBoundingClientRect()
      api.setSiteBounds(failed ? { x, y, width: 0, height: 0 } : { x, y, width: w, height })
    }
    const observer = new ResizeObserver(place)
    observer.observe(element)
    // a panel changing sides moves the room without resizing it
    window.addEventListener('resize', place)
    place()
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', place)
    }
  }, [api, failed])

  const toggle = (): void => {
    setHidden(!hidden)
    try {
      localStorage.setItem(PANEL_KEY, hidden ? '0' : '1')
    } catch {
      // not remembered, still toggled
    }
  }
  const tool = (label: string, icon: ReactElement, run: () => void, disabled = false) => (
    <button
      type="button"
      className="ntn-tool"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={run}
    >
      {icon}
    </button>
  )
  return (
    <div className="ntn-tab">
      <div className="ntn-bar" role="toolbar" aria-label="Notion">
        {tool(
          t('back'),
          <Icon d="M15 5l-7 7 7 7" flip />,
          () => api.siteCommand('back'),
          !site?.canGoBack,
        )}
        {tool(
          t('forward'),
          <Icon d="M9 5l7 7-7 7" flip />,
          () => api.siteCommand('forward'),
          !site?.canGoForward,
        )}
        {tool(t('reload'), <Icon d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4" />, () =>
          api.siteCommand('reload'),
        )}
        <span className="ntn-title">{site?.title || 'Notion'}</span>
        {site?.loading && <span className="ntn-loading" aria-hidden="true" />}
        {tool(
          t('external'),
          <Icon d="M14 4h6v6M20 4l-9 9M18 14v5H5V6h5" />,
          () => api.siteCommand('external'),
          !site?.url,
        )}
        <button
          type="button"
          className="ntn-tool ntn-ai"
          aria-pressed={!hidden}
          title={t(hidden ? 'aiShow' : 'aiHide')}
          aria-label={t(hidden ? 'aiShow' : 'aiHide')}
          onClick={toggle}
        >
          AI
        </button>
      </div>
      <div className="ntn-body">
        <div className="ntn-room" ref={room}>
          {failed && (
            <div className="ntn-failed" role="alert">
              <p>{t('siteFailed')}</p>
              <button
                type="button"
                className="ntn-btn"
                onClick={() => api.siteCommand(site?.url ? 'reload' : 'home')}
              >
                {t('reload')}
              </button>
            </div>
          )}
        </div>
        {/* kept while hidden: an answer still being written goes on */}
        <aside className="ntn-panel" style={{ width }} hidden={hidden} aria-label="AI">
          <PaneResizer width={width} onWidth={setWidth} />
          {status && status.phase !== 'connected' && (
            <div className="ntn-warn" role="status">
              {problemOf(t, status) || t('connectFirst')}
              {status.phase !== 'connecting' && (
                <button
                  type="button"
                  className="ntn-btn ntn-primary"
                  onClick={() => void api.connect()}
                >
                  {t('connect')}
                </button>
              )}
            </div>
          )}
          {status && !readable && (
            <div className="ntn-warn" role="status">
              {t('otherAccount', { account: accountOf(status) })}
            </div>
          )}
          {children}
        </aside>
      </div>
    </div>
  )
}

const Icon = ({
  d,
  flip,
  size = 16,
}: {
  d: string
  flip?: boolean
  size?: number
}): ReactElement => (
  <svg
    className={flip ? 'ntn-flip' : undefined}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
)

/** a page with an N: names the service without using its logo */
export const NotionMark = ({ size = 16 }: { size?: number }): ReactElement => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="12" height="12" rx="2.4" stroke="currentColor" strokeWidth="1.17" />
    <path
      d="M5.7 11V5.2L10.3 11V5.2"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

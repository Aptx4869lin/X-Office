import { readFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import {
  session,
  shell,
  WebContentsView,
  type BrowserWindow,
  type Session,
  type WebContents,
} from 'electron'
import { safeExternalUrl } from '@genoffice/electron-utils'
import {
  isNotionUrl,
  NOTION_CHANNELS,
  NOTION_HOME,
  pageIdFromUrl,
  type NotionSiteCommand,
  type NotionSiteState,
  type SiteBounds,
} from './index'

/** Cookies of the Notion tab; nothing else in the app uses this storage. */
const PARTITION = 'persist:notion'

interface Site {
  view: WebContentsView
  /** the part of the tab's page it covers, in the window's pixels; null while it is not shown */
  place: SiteBounds | null
  arrange(): void
  failed: boolean
}
/** by the webContents id of the tab page each one lies in */
const sites = new Map<number, Site>()

export const isNotionSite = (contents: WebContents): boolean =>
  [...sites.values()].some(({ view }) => view.webContents === contents)

/** The browser this is, without the Electron token some sign-in pages turn away. */
export function siteUserAgent(original: string, chrome: string): string {
  const platform = /^[^)]*\)/.exec(original)?.[0] ?? 'Mozilla/5.0'
  const version = chrome.split('.')[0]
  return `${platform} AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version}.0.0.0 Safari/537.36 XOffice/1.0`
}

let prepared: Session | null = null
function siteSession(): Session {
  if (prepared) return prepared
  prepared = session.fromPartition(PARTITION)
  prepared.setUserAgent(siteUserAgent(prepared.getUserAgent(), process.versions.chrome))
  const allowed = (permission: string, origin: string): boolean =>
    permission === 'clipboard-sanitized-write' && isNotionUrl(origin)
  prepared.setPermissionRequestHandler((_contents, permission, done, details) =>
    done(allowed(permission, details.requestingUrl)),
  )
  prepared.setPermissionCheckHandler((_contents, permission, origin) => allowed(permission, origin))
  return prepared
}

const isSecure = (url: string): boolean => url.startsWith('https://')

/** The app blocks every navigation of its own pages; here pages may move, over https only. */
function letBrowse(contents: WebContents): void {
  contents.removeAllListeners('will-navigate')
  const guard = (event: { url: string; isMainFrame: boolean; preventDefault(): void }): void => {
    if (event.isMainFrame && !isSecure(event.url)) event.preventDefault()
  }
  contents.on('will-navigate', guard)
  contents.on('will-redirect', guard)
}

const openOutside = (url: string): void => {
  const target = safeExternalUrl(url)
  if (target) void shell.openExternal(target)
}

function stateOf({ view, failed }: Site): NotionSiteState {
  const contents = view.webContents
  const url = contents.getURL()
  const title = contents.getTitle()
  const id = pageIdFromUrl(url)
  return {
    url,
    title,
    page: id ? { id, url, title } : null,
    canGoBack: contents.navigationHistory.canGoBack(),
    canGoForward: contents.navigationHistory.canGoForward(),
    loading: contents.isLoadingMainFrame(),
    failed,
  }
}

function lastUrl(file: string): string {
  try {
    const { url } = JSON.parse(readFileSync(file, 'utf8')) as { url?: unknown }
    if (typeof url === 'string' && isNotionUrl(url)) return url
  } catch {
    // first use, or a damaged file
  }
  return NOTION_HOME
}

/**
 * Puts Notion's own web app over part of the tab's page. It gets no preload and
 * its own storage: it cannot reach this app, its files or its sign-ins.
 *
 * It lies beside the tab in the window, not inside it: macOS draws a page over
 * every view nested in its own. So it follows the tab when that moves or hides.
 */
export function attachNotionSite(
  host: WebContentsView,
  deps: { window: BrowserWindow; file: string; onTitle: (title: string) => void },
): void {
  const view = new WebContentsView({
    webPreferences: {
      session: siteSession(),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })
  const contents = view.webContents
  const hostContents = host.webContents
  const hostId = hostContents.id
  const { window } = deps
  const site: Site = {
    view,
    failed: false,
    place: null,
    arrange: () => {
      if (window.isDestroyed() || contents.isDestroyed()) return
      const shown = site.place !== null && host.getVisible()
      if (shown && site.place) {
        const tab = host.getBounds()
        const { x, y, width, height } = site.place
        view.setBounds({ x: tab.x + x, y: tab.y + y, width, height })
        // tabs opened later were put above it
        window.contentView.addChildView(view)
      }
      view.setVisible(shown)
    },
  }
  sites.set(hostId, site)
  view.setVisible(false)
  window.contentView.addChildView(view)
  host.on('bounds-changed', site.arrange)
  // a view tells nobody when it is shown or hidden
  const setHostVisible = host.setVisible.bind(host)
  host.setVisible = (visible) => {
    setHostVisible(visible)
    site.arrange()
  }
  hostContents.once('destroyed', () => {
    sites.delete(hostId)
    if (!window.isDestroyed()) window.contentView.removeChildView(view)
    if (!contents.isDestroyed()) contents.close()
  })

  // a link to a Notion page in an answer opens beside the answer
  hostContents.setWindowOpenHandler(({ url }) => {
    if (isNotionUrl(url)) void contents.loadURL(url).catch(() => undefined)
    else openOutside(url)
    return { action: 'deny' }
  })

  const report = (): void => {
    if (hostContents.isDestroyed() || contents.isDestroyed()) return
    const state = stateOf(site)
    hostContents.send(NOTION_CHANNELS.siteStateChanged, state)
    if (state.page && state.title) deps.onTitle(state.title)
  }
  const moved = (): void => {
    report()
    const url = contents.getURL()
    if (pageIdFromUrl(url))
      void writeFile(deps.file, JSON.stringify({ url }), { mode: 0o600 }).catch(() => undefined)
  }
  letBrowse(contents)
  contents.on('did-navigate', moved)
  contents.on('did-navigate-in-page', moved)
  contents.on('page-title-updated', report)
  contents.on('did-start-loading', report)
  contents.on('did-stop-loading', report)
  contents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument) site.failed = false
  })
  contents.on('did-fail-load', (_event, code, _text, _url, isMainFrame) => {
    // -3: replaced by another navigation
    if (!isMainFrame || code === -3) return
    site.failed = true
    report()
  })
  contents.on('render-process-gone', () => {
    site.failed = true
    report()
  })
  contents.setWindowOpenHandler(({ url, disposition }) => {
    // the window of "Continue with Google", which reports back to this page
    if (disposition === 'new-window' && (url === 'about:blank' || isSecure(url)))
      return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true } }
    if (isNotionUrl(url)) void contents.loadURL(url).catch(() => undefined)
    else openOutside(url)
    return { action: 'deny' }
  })
  contents.on('did-create-window', ({ webContents }) => {
    letBrowse(webContents)
    webContents.setWindowOpenHandler(({ url }) => {
      openOutside(url)
      return { action: 'deny' }
    })
  })
  void contents.loadURL(lastUrl(deps.file)).catch(() => undefined)
}

export const siteState = (hostId: number): NotionSiteState | null => {
  const site = sites.get(hostId)
  return site ? stateOf(site) : null
}

export function placeSite(host: WebContents, bounds: SiteBounds): void {
  const site = sites.get(host.id)
  if (!site) return
  const zoom = host.getZoomFactor()
  const [x, y, width, height] = [bounds.x, bounds.y, bounds.width, bounds.height].map((value) =>
    Math.max(0, Math.round((Number(value) || 0) * zoom)),
  ) as [number, number, number, number]
  site.place = width > 0 && height > 0 ? { x, y, width, height } : null
  site.arrange()
}

export function commandSite(hostId: number, command: NotionSiteCommand): void {
  const site = sites.get(hostId)
  if (!site) return
  const { webContents } = site.view
  const { navigationHistory } = webContents
  if (command === 'back') navigationHistory.goBack()
  else if (command === 'forward') navigationHistory.goForward()
  else if (command === 'reload') webContents.reload()
  else if (command === 'home') void webContents.loadURL(NOTION_HOME).catch(() => undefined)
  else if (command === 'external') openOutside(webContents.getURL())
}

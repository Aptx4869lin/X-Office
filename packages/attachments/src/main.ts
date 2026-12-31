import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import {
  isBesideDocument,
  sharedPathGrants,
  showOpenDialogWithMemory,
} from '@genoffice/electron-utils'
import { readAnyFile } from '@genoffice/file-parse'
import { createI18n, getUiLang, type Lang } from '@genoffice/i18n'
import {
  ATTACHMENT_CHANNELS,
  ATTACHMENT_IMAGE_EXTS,
  type AttachmentAddResult,
  type AttachmentImageResult,
  type AttachmentReadResult,
} from './index'
import { sentPicture } from './picture'
import { attachmentStrings } from './strings'

const MAX_PASTED_MB = 100
const MAX_SLICE_CHARS = 48_000
const MAX_CACHED = 8
const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
}
const CHARSET: Partial<Record<Lang, string>> = {
  zh: 'gb18030',
  'zh-TW': 'big5',
  ja: 'shift_jis',
  ko: 'euc-kr',
}

const translate = createI18n(attachmentStrings)
const tm = (key: keyof typeof attachmentStrings.zh, params?: Record<string, string | number>) =>
  translate(getUiLang(), key, params)

const extOf = (path: string) => extname(path).slice(1).toLowerCase()

type Documents = (webContentsId: number) => Iterable<string | undefined>
const documents: Documents[] = []
type ConvertWorkbook = (path: string, targetPath: string) => Promise<unknown>
let convertWorkbook: ConvertWorkbook | undefined

/** the spreadsheet engine, for workbooks older than .xlsx */
export function setAttachmentWorkbookConverter(convert: ConvertWorkbook): void {
  convertWorkbook = convert
}

/**
 * A path from the renderer is served only when the user gave that file to this view (file
 * dialog, drop, paste) or it lies beside a document open in it.
 */
function allowed(wcId: number, path: unknown): path is string {
  if (typeof path !== 'string') return false
  if (sharedPathGrants().has(wcId, path)) return true
  for (const open of documents) {
    for (const document of open(wcId)) if (isBesideDocument(document, path)) return true
  }
  return false
}

const KEPT_MS = 7 * 24 * 60 * 60 * 1000
let pruned = false

const tempFolder = async () => {
  const folder = join(app.getPath('temp'), 'genoffice-pasted')
  await mkdir(folder, { recursive: true })
  if (!pruned) {
    pruned = true
    void prune(folder)
  }
  return folder
}

/** once a run, what was pasted more than a week ago */
async function prune(folder: string): Promise<void> {
  for (const name of await readdir(folder).catch(() => [])) {
    const path = join(folder, name)
    const info = await stat(path).catch(() => null)
    if (info && info.mtimeMs < Date.now() - KEPT_MS) {
      await rm(path, { recursive: true, force: true }).catch(() => {})
    }
  }
}

async function collect(wcId: number, paths: readonly unknown[]): Promise<AttachmentAddResult> {
  const result: AttachmentAddResult = { accepted: [], rejected: [] }
  for (const path of paths) {
    if (typeof path !== 'string') continue
    const name = basename(path)
    const reject = (reason: string) => result.rejected.push(`${name}: ${reason}`)
    if (!allowed(wcId, path)) {
      reject(tm('errUnreadable'))
      continue
    }
    try {
      const info = await stat(path)
      if (!info.isFile()) {
        reject(tm('errNotFile'))
        continue
      }
      const picture = await sentPicture(path, info.size, tempFolder)
      if (picture) {
        sharedPathGrants().grant(wcId, [picture.path])
        result.accepted.push(picture)
      } else {
        const ext = extOf(path)
        // a picture no model could be sent is attached as the plain file it is
        const unsent = ATTACHMENT_IMAGE_EXTS.has(ext) && picture === null
        result.accepted.push({ path, name, ext: unsent ? '' : ext, sizeBytes: info.size })
      }
    } catch {
      reject(tm('errUnreadable'))
    }
  }
  return result
}

/** text by path, good while the file keeps its time and size */
const textCache = new Map<string, { stamp: string; text: Promise<string> }>()

async function textOf(path: string): Promise<string> {
  const info = await stat(path)
  const stamp = `${info.mtimeMs}:${info.size}`
  const cached = textCache.get(path)
  if (cached?.stamp === stamp) return cached.text
  const text = readAnyFile(path, {
    charset: CHARSET[getUiLang()],
    convertWorkbook: convertWorkbook ? workbookBytes : undefined,
  })
  textCache.delete(path)
  textCache.set(path, { stamp, text })
  text.catch(() => textCache.delete(path))
  const oldest = textCache.keys().next().value
  if (textCache.size > MAX_CACHED && oldest !== undefined) textCache.delete(oldest)
  return text
}

async function workbookBytes(path: string): Promise<Uint8Array> {
  const folder = await mkdtemp(join(await tempFolder(), 'workbook-'))
  try {
    const target = join(folder, 'workbook.xlsx')
    await convertWorkbook!(path, target)
    return await readFile(target)
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

async function savePasted(data: unknown, ext: unknown, name: unknown): Promise<string | null> {
  const bytes =
    data instanceof ArrayBuffer
      ? new Uint8Array(data)
      : ArrayBuffer.isView(data)
        ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
        : null
  if (!bytes || bytes.length === 0) return null
  if (bytes.length > MAX_PASTED_MB * 1024 * 1024) {
    throw new Error(tm('errTooLarge', { mb: MAX_PASTED_MB }))
  }
  const cleanExt = String(ext ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12)
  // a folder of its own keeps the name readable, and apart from a file of the same name
  const folder = await mkdtemp(join(await tempFolder(), 'pasted-'))
  const stem =
    basename(String(name ?? ''))
      .replace(/\.[^.]*$/, '')
      .replace(/[^\p{L}\p{N} ._-]/gu, '_')
      .replace(/^\.+/, '')
      .slice(0, 80) || 'pasted'
  const path = join(folder, cleanExt ? `${stem}.${cleanExt}` : stem)
  await writeFile(path, bytes)
  return path
}

const NOT_GRANTED =
  'path not granted to this view: the file is no longer available; ask the user to attach it again'

let registered = false

/**
 * The attachments of the AI panels. Every app names the documents its views have open; the
 * handlers are shared, so the first call registers them for all.
 */
export function registerAttachmentsIpc(documentsOf: Documents): void {
  documents.push(documentsOf)
  if (registered) return
  registered = true

  ipcMain.handle(ATTACHMENT_CHANNELS.pick, async (e): Promise<AttachmentAddResult | null> => {
    const win =
      BrowserWindow.fromWebContents(e.sender) ?? BrowserWindow.getFocusedWindow() ?? undefined
    const picked = await showOpenDialogWithMemory(dialog, win, {
      title: tm('dlgAddAttachment'),
      properties: ['openFile', 'multiSelections'],
    })
    if (picked.canceled || picked.filePaths.length === 0) return null
    sharedPathGrants().grant(e.sender.id, picked.filePaths)
    return collect(e.sender.id, picked.filePaths)
  })

  // the preload bridge records dropped and pasted files before a panel names them here; granting
  // them on the renderer's word would let it read whatever it names
  ipcMain.handle(ATTACHMENT_CHANNELS.add, (e, paths: unknown) =>
    collect(e.sender.id, Array.isArray(paths) ? paths : []),
  )

  ipcMain.handle(
    ATTACHMENT_CHANNELS.addPasted,
    async (e, data: unknown, ext: unknown, name: unknown): Promise<AttachmentAddResult> => {
      const label = String(name || ext || '')
      try {
        const path = await savePasted(data, ext, name)
        if (!path) return { accepted: [], rejected: [`${label}: ${tm('errUnreadable')}`] }
        sharedPathGrants().grant(e.sender.id, [path])
        return await collect(e.sender.id, [path])
      } catch (err) {
        return { accepted: [], rejected: [`${label}: ${messageOf(err)}`] }
      }
    },
  )

  ipcMain.handle(
    ATTACHMENT_CHANNELS.read,
    async (e, path: unknown, offset: unknown, maxChars: unknown): Promise<AttachmentReadResult> => {
      if (!allowed(e.sender.id, path)) return { ok: false, error: NOT_GRANTED }
      try {
        const text = await textOf(path)
        const start = Math.max(0, Math.floor(Number(offset)) || 0)
        const size = Math.min(Math.max(1, Math.floor(Number(maxChars)) || 1), MAX_SLICE_CHARS)
        return {
          ok: true,
          name: basename(path),
          text: text.slice(start, start + size),
          totalChars: text.length,
          offset: start,
        }
      } catch (err) {
        return { ok: false, error: messageOf(err) }
      }
    },
  )

  ipcMain.handle(
    ATTACHMENT_CHANNELS.readImage,
    async (e, path: unknown): Promise<AttachmentImageResult> => {
      if (!allowed(e.sender.id, path)) return { ok: false, error: NOT_GRANTED }
      const mime = MIME[extOf(path)]
      const unreadable = { ok: false, error: `${basename(path)}: ${tm('errUnreadable')}` }
      if (!mime) return unreadable
      try {
        return { ok: true, base64: (await readFile(path)).toString('base64'), mime }
      } catch {
        return unreadable
      }
    },
  )
}

const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err))

import { readFile, stat } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { BrowserWindow, dialog, ipcMain } from 'electron'
import {
  isBesideDocument,
  sharedPathGrants,
  showOpenDialogWithMemory,
} from '@genoffice/electron-utils'
import { parseFileToText } from '@genoffice/file-parse'
import { createI18n, getUiLang } from '@genoffice/i18n'
import {
  ATTACHMENT_CHANNELS,
  type AttachmentAddResult,
  type AttachmentReadResult,
} from '../shared/attachments'
import { attachmentStrings } from './attachment-strings'

const MAX_MB = 50
const MAX_BYTES = MAX_MB * 1024 * 1024
const MAX_SLICE_CHARS = 48_000
const MAX_CACHED = 8

const DOCUMENT_EXTS = ['doc', 'docx', 'pdf', 'pptx', 'ppt', 'xlsx', 'xlsm', 'xls']
const TEXT_EXTS = (
  'txt md markdown csv tsv json yaml yml xml html htm log ' +
  'js ts tsx jsx py java c h cpp go rs rb sh sql css'
).split(' ')
const FILE_EXTS = new Set([...DOCUMENT_EXTS, ...TEXT_EXTS])
const PICTURE_MIME = new Map([
  ['png', 'image/png'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['gif', 'image/gif'],
  ['webp', 'image/webp'],
])

const translate = createI18n(attachmentStrings)
const tm = (key: keyof typeof attachmentStrings.zh, params?: Record<string, string | number>) =>
  translate(getUiLang(), key, params)

const extOf = (path: string) => extname(path).slice(1).toLowerCase()

async function collect(paths: readonly string[]): Promise<AttachmentAddResult> {
  const result: AttachmentAddResult = { files: [], pictures: [], rejected: [] }
  for (const path of paths) {
    const name = basename(path)
    const ext = extOf(path)
    const mime = PICTURE_MIME.get(ext)
    const reject = (reason: string) => result.rejected.push(`${name}: ${reason}`)
    if (!mime && !FILE_EXTS.has(ext)) {
      reject(tm('errUnsupportedExt', { ext }))
      continue
    }
    try {
      const info = await stat(path)
      if (!info.isFile()) reject(tm('errNotFile'))
      else if (info.size > MAX_BYTES) reject(tm('errTooLarge', { mb: MAX_MB }))
      else if (mime) result.pictures.push({ name, mime, bytes: await readFile(path) })
      else result.files.push({ path, name, ext, sizeBytes: info.size })
    } catch {
      reject(tm('errUnreadable'))
    }
  }
  return result
}

/** parsed text by path, good while the file keeps its time and size */
const textCache = new Map<string, { stamp: string; text: string }>()

async function textOf(path: string): Promise<string> {
  const info = await stat(path)
  if (info.size > MAX_BYTES) throw new Error(tm('errTooLarge', { mb: MAX_MB }))
  const stamp = `${info.mtimeMs}:${info.size}`
  const cached = textCache.get(path)
  if (cached?.stamp === stamp) return cached.text
  const parsed = await parseFileToText(path)
  if (!parsed.ok || parsed.kind !== 'text' || parsed.text == null) {
    throw new Error(parsed.error ?? tm('errParseFailed'))
  }
  textCache.delete(path)
  textCache.set(path, { stamp, text: parsed.text })
  if (textCache.size > MAX_CACHED) textCache.delete(textCache.keys().next().value!)
  return parsed.text
}

/**
 * The AI panel's attachments. A path from the renderer is served only when the user gave that
 * file to this view (file dialog, drop, paste) or it lies beside the open document.
 */
export function registerAttachmentsIpc(
  documentPath: (webContentsId: number) => string | undefined,
): void {
  const allowed = (wcId: number, path: unknown): path is string =>
    typeof path === 'string' &&
    (sharedPathGrants().has(wcId, path) || isBesideDocument(documentPath(wcId), path))

  ipcMain.handle(ATTACHMENT_CHANNELS.pick, async (e): Promise<AttachmentAddResult | null> => {
    const win =
      BrowserWindow.fromWebContents(e.sender) ?? BrowserWindow.getFocusedWindow() ?? undefined
    const picked = await showOpenDialogWithMemory(dialog, win, {
      title: tm('dlgAddAttachment'),
      filters: [
        { name: tm('filterSupported'), extensions: [...FILE_EXTS, ...PICTURE_MIME.keys()] },
        { name: tm('filterAll'), extensions: ['*'] },
      ],
      properties: ['openFile', 'multiSelections'],
    })
    if (picked.canceled || picked.filePaths.length === 0) return null
    sharedPathGrants().grant(e.sender.id, picked.filePaths)
    return collect(picked.filePaths)
  })

  // the preload bridge records dropped and pasted files before the panel names them here
  ipcMain.handle(ATTACHMENT_CHANNELS.add, (e, paths: unknown) =>
    collect(Array.isArray(paths) ? paths.filter((path) => allowed(e.sender.id, path)) : []),
  )

  ipcMain.handle(
    ATTACHMENT_CHANNELS.read,
    async (e, path: unknown, offset: unknown, maxChars: unknown): Promise<AttachmentReadResult> => {
      if (!allowed(e.sender.id, path)) {
        // an attachment of an earlier session: the permission to read it ended with that session
        return {
          ok: false,
          error: 'this file is no longer available; ask the user to attach it again',
        }
      }
      const ext = extOf(path)
      if (!FILE_EXTS.has(ext)) return { ok: false, error: tm('errUnsupportedExt', { ext }) }
      try {
        const text = await textOf(path)
        const start = Math.max(0, Math.floor(Number(offset)) || 0)
        const size = Math.min(Math.max(1, Math.floor(Number(maxChars)) || 1), MAX_SLICE_CHARS)
        return {
          ok: true,
          text: text.slice(start, start + size),
          totalChars: text.length,
          offset: start,
        }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) }
      }
    },
  )
}

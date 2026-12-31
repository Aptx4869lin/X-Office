/**
 * Text of any file the user hands to the assistant. What parseFileToText knows goes through it;
 * everything else is recognised by its content, not by its name: text in any encoding, other
 * office formats, archives, mail. A file without text yields a short description that says so,
 * so the assistant can tell the user instead of guessing.
 */
import { open, readFile, stat } from 'node:fs/promises'
import { basename, extname } from 'node:path'
import { gunzipSync } from 'node:zlib'
import * as CFB from 'cfb'
import JSZip from 'jszip'
import { decodeCsvBuffer } from '@genoffice/xlsx-gateway/gateway/csv-import'
import { docToText } from './doc'
import { docxToText } from './docx'
import { pdfToText } from './pdf'
import { pptToText } from './ppt'
import { pptxToText } from './pptx'
import { xlsxToText } from './xlsx'

export interface ReadAnyFileOptions {
  /** the legacy charset to prefer for text that is not UTF-8, such as gb18030 */
  charset?: string | undefined
  /** turns an old workbook (.xls, .xlsb) into the bytes of an .xlsx */
  convertWorkbook?: ((path: string) => Promise<Uint8Array>) | undefined
}

const MB = 1024 * 1024
const HEAD_BYTES = 64 * 1024
/** a plain-text file is read up to here, with a note when it goes on */
const MAX_TEXT_BYTES = 20 * MB
/** a document or archive has to be loaded whole */
const MAX_DOCUMENT_BYTES = 300 * MB
const MAX_CHARS = 5_000_000
const MAX_LISTED = 500
const MAX_ENTRY_BYTES = 2 * MB
const MAX_ARCHIVE_CHARS = 1_000_000

const sizeOf = (bytes: number) =>
  bytes < 1024
    ? `${bytes} B`
    : bytes < MB
      ? `${Math.round(bytes / 1024)} KB`
      : `${(bytes / MB).toFixed(1)} MB`

const starts = (bytes: Uint8Array, ...magic: number[]) =>
  magic.every((byte, index) => bytes[index] === byte)

/** bytes with NULs or control codes are no text, unless they are UTF-16 */
function isText(bytes: Uint8Array): boolean {
  if (bytes.length === 0) return true
  if (starts(bytes, 0xff, 0xfe) || starts(bytes, 0xfe, 0xff)) return true
  const nuls = [0, 0]
  let controls = 0
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i]!
    if (byte === 0) nuls[i % 2]! += 1
    else if (byte < 32 && !(byte >= 9 && byte <= 13) && byte !== 27) controls += 1
  }
  if (controls > bytes.length * 0.005) return false
  const [even, odd] = nuls as [number, number]
  if (even + odd === 0) return true
  // Latin text in UTF-16 has its NULs on one side only
  return Math.min(even, odd) === 0 && Math.max(even, odd) > bytes.length * 0.2
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }
const unescape = (text: string) =>
  text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (whole, name: string) => {
    if (name[0] !== '#') return name === 'nbsp' ? ' ' : (ENTITIES[name] ?? whole)
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1))
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
  })

/** the words of a markup document, its blocks on lines of their own */
function markupText(markup: string, blocks: RegExp, cells?: RegExp): string {
  let text = markup.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '').replace(/[\r\n\t]+/g, ' ')
  if (cells) text = text.replace(cells, '\t')
  return unescape(text.replace(blocks, '\n').replace(/<[^>]*>/g, ''))
    .replace(/ {2,}/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
const HTML_BLOCKS = /<\/(p|div|h[1-6]|li|tr|section|title|blockquote)>|<br\s*\/?>/gi
const ODF_BLOCKS = /<\/text:(p|h)>|<\/table:table-row>|<text:line-break\/>/g

const archive = (bytes: Uint8Array, charset?: string) =>
  JSZip.loadAsync(bytes, {
    // names from older Windows tools are in the system's charset
    decodeFileName: (name) => decodeCsvBuffer(Uint8Array.from(name as Uint8Array), charset),
  })

/** an entry up to a limit, however much more it inflates to */
function entryBytes(entry: JSZip.JSZipObject, limit = MAX_ENTRY_BYTES): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const parts: Buffer[] = []
    let size = 0
    let done = false
    const stream = entry.nodeStream('nodebuffer')
    const finish = () => {
      if (done) return
      done = true
      resolve(Buffer.concat(parts).subarray(0, limit))
    }
    stream.on('data', (part: Buffer) => {
      if (done) return
      parts.push(part)
      size += part.length
      if (size >= limit) {
        stream.pause()
        finish()
      }
    })
    stream.on('end', finish)
    stream.on('error', reject)
  })
}

const natural = new Intl.Collator('en', { numeric: true }).compare
const entriesOf = (zip: JSZip, name: RegExp) =>
  Object.values(zip.files)
    .filter((entry) => !entry.dir && name.test(entry.name))
    .sort((a, b) => natural(a.name, b.name))

async function markupEntries(
  zip: JSZip,
  name: RegExp,
  blocks: RegExp,
  cells?: RegExp,
): Promise<string> {
  const parts: string[] = []
  let chars = 0
  for (const entry of entriesOf(zip, name)) {
    if (chars > MAX_CHARS) break
    const text = markupText((await entryBytes(entry, 50 * MB)).toString('utf8'), blocks, cells)
    chars += text.length
    if (text) parts.push(text)
  }
  return parts.join('\n\n')
}

interface Listed {
  name: string
  size?: number | undefined
  read?: () => Promise<Uint8Array>
}

/** what an archive holds: every name, then the text of its plain-text files */
async function listing(kind: string, entries: Listed[], charset?: string): Promise<string> {
  const names = entries
    .slice(0, MAX_LISTED)
    .map(({ name, size }) => (size === undefined ? name : `${name} (${sizeOf(size)})`))
  if (entries.length > MAX_LISTED) names.push(`… and ${entries.length - MAX_LISTED} more`)
  const parts = [`[${kind} with ${entries.length} files]\n${names.join('\n')}`]
  let left = MAX_ARCHIVE_CHARS
  for (const { name, read } of entries.slice(0, MAX_LISTED)) {
    if (left <= 0) {
      parts.push('[The remaining files are not shown.]')
      break
    }
    if (!read || /(^|\/)(__MACOSX\/|\.DS_Store$)/.test(name)) continue
    const bytes = await read().catch(() => null)
    if (!bytes?.length || !isText(bytes.subarray(0, HEAD_BYTES))) continue
    const text = decodeCsvBuffer(bytes, charset).slice(0, left)
    left -= text.length
    parts.push(`===== ${name} =====\n${text}`)
  }
  return parts.join('\n\n')
}

async function zipText(
  bytes: Uint8Array,
  path: string,
  opts: ReadAnyFileOptions,
): Promise<string | null> {
  const zip = await archive(bytes, opts.charset)
  const has = (name: string) => zip.file(name) !== null
  const buffer = Buffer.from(bytes)
  if (has('word/document.xml')) return docxToText(buffer, { maxChars: MAX_CHARS })
  if (has('ppt/presentation.xml')) return pptxToText(buffer)
  if (has('xl/workbook.xml')) return xlsxToText(buffer, { maxChars: MAX_CHARS })
  if (has('xl/workbook.bin')) return workbookText(path, opts)
  if (has('visio/document.xml'))
    return markupEntries(zip, /^visio\/pages\/page\d+\.xml$/, /<\/Text>/g)
  if (entriesOf(zip, /^Contents\/section\d+\.xml$/).length > 0)
    return markupEntries(zip, /^Contents\/section\d+\.xml$/, /<\/hp:p>/g)
  if (has('META-INF/container.xml') && entriesOf(zip, /\.opf$/i).length > 0)
    return markupEntries(zip, /\.x?html?$/i, HTML_BLOCKS)
  if (has('META-INF/manifest.xml') && has('content.xml'))
    return markupEntries(zip, /^content\.xml$/, ODF_BLOCKS, /<\/text:p><\/table:table-cell>/g)
  // Pages, Numbers and Keynote keep a preview beside their own format
  const preview = zip.file('QuickLook/Preview.pdf')
  if (preview) {
    const text = await pdfToText(await entryBytes(preview, 100 * MB))
    if (text.trim()) return text
  }
  if (entriesOf(zip, /^Index(\/|\.zip$)/).length > 0) {
    throw new Error(
      'Pages, Numbers and Keynote files keep their text in a closed format; ask the user to export it as PDF or as an Office file',
    )
  }
  const entries = Object.values(zip.files).filter((entry) => !entry.dir)
  return listing(
    'ZIP archive',
    entries.map((entry) => ({ name: entry.name, read: () => entryBytes(entry) })),
    opts.charset,
  )
}

async function workbookText(path: string, opts: ReadAnyFileOptions): Promise<string> {
  if (!opts.convertWorkbook) throw new Error('This older workbook format cannot be read here')
  const bytes = await opts.convertWorkbook(path)
  return xlsxToText(Buffer.from(bytes), { maxChars: MAX_CHARS })
}

/** subject, people and body of an Outlook message */
function mailText(file: CFB.CFB$Container): string {
  const field = (id: string) => {
    for (const type of ['001F', '001E']) {
      // the first match is the message itself; its attachments are deeper
      const index = file.FullPaths.findIndex((path) =>
        new RegExp(`^[^/]+/__substg1\\.0_${id}${type}$`, 'i').test(path),
      )
      const content = file.FileIndex[index]?.content
      if (!content) continue
      const bytes = Uint8Array.from(content as Iterable<number>)
      return type === '001F' ? Buffer.from(bytes).toString('utf16le') : decodeCsvBuffer(bytes)
    }
    return ''
  }
  const lines = [
    ['From', `${field('0C1A')} ${field('0C1F')}`.trim()],
    ['To', field('0E04')],
    ['Cc', field('0E03')],
    ['Subject', field('0037')],
  ].flatMap(([name, value]) => (value ? [`${name}: ${value}`] : []))
  return `${lines.join('\n')}\n\n${field('1000')}`.trim()
}

async function compoundText(
  bytes: Buffer,
  path: string,
  opts: ReadAnyFileOptions,
): Promise<string | null> {
  const file = CFB.read(bytes, { type: 'buffer' })
  const has = (name: RegExp) => file.FullPaths.some((path) => name.test(path))
  if (has(/^[^/]+\/WordDocument$/i)) return docToText(bytes)
  if (has(/^[^/]+\/PowerPoint Document$/i)) return pptToText(bytes)
  if (has(/^[^/]+\/(Workbook|Book)$/i)) return workbookText(path, opts)
  if (has(/^[^/]+\/__properties_version1\.0$/i)) return mailText(file)
  if (has(/^[^/]+\/EncryptedPackage$/i)) throw new Error('The file is protected by a password')
  if (has(/^[^/]+\/BodyText\//i)) return hangulText(bytes)
  return null
}

async function hangulText(bytes: Uint8Array): Promise<string> {
  const { convertHwpToDocx } = await import('@genoffice/hwp2docx')
  return docxToText(Buffer.from((await convertHwpToDocx(bytes)).docx), { maxChars: MAX_CHARS })
}

const isTar = (bytes: Buffer) => bytes.subarray(257, 262).toString('latin1') === 'ustar'

function tarEntries(bytes: Buffer): Listed[] {
  const entries: Listed[] = []
  for (let at = 0; at + 512 <= bytes.length && bytes[at] !== 0;) {
    const header = bytes.subarray(at, at + 512)
    const text = (from: number, to: number) =>
      header.subarray(from, to).toString('utf8').replace(/\0.*$/s, '')
    const size = parseInt(text(124, 136).trim(), 8)
    if (!(size >= 0)) break
    const from = at + 512
    const type = String.fromCharCode(header[156] ?? 0)
    if (type === '0' || type === '\0') {
      const folder = text(345, 500)
      entries.push({
        name: folder ? `${folder}/${text(0, 100)}` : text(0, 100),
        size,
        read: async () => bytes.subarray(from, Math.min(from + size, from + MAX_ENTRY_BYTES)),
      })
    }
    at = from + Math.ceil(size / 512) * 512
  }
  return entries
}

/* eslint-disable no-control-regex -- file headers hold control characters */
const SIGNATURES: [string, RegExp][] = [
  ['RAR archive', /^Rar!/],
  ['7-Zip archive', /^7z\xbc\xaf/],
  ['Bzip2 archive', /^BZh/],
  ['XZ archive', /^\xfd7zXZ/],
  ['SQLite database', /^SQLite format 3/],
  ['video or audio (MP4 family)', /^[\s\S]{4}ftyp/],
  ['Matroska or WebM video', /^\x1aE\xdf\xa3/],
  ['MP3 audio', /^(ID3|\xff[\xfb\xf3\xf2])/],
  ['WAV audio', /^RIFF[\s\S]{4}WAVE/],
  ['AVI video', /^RIFF[\s\S]{4}AVI /],
  ['FLAC audio', /^fLaC/],
  ['Ogg audio', /^OggS/],
  ['font', /^(\0\x01\0\0|OTTO|wOF[F2]|ttcf)/],
  ['Windows program', /^MZ/],
  ['Linux program', /^\x7fELF/],
  ['macOS program', /^([\xce\xcf]\xfa\xed\xfe|\xca\xfe\xba\xbe)/],
  ['Photoshop picture', /^8BPS/],
  ['AutoCAD drawing', /^AC10\d\d/],
]
/* eslint-enable no-control-regex */

/** what is said about a file nothing could be read from */
function described(path: string, size: number, head: Uint8Array, reason?: string): string {
  const ext = extname(path).slice(1).toLowerCase()
  const start = Buffer.from(head.subarray(0, 32)).toString('latin1')
  const kind = SIGNATURES.find(([, magic]) => magic.test(start))?.[0]
  return [
    `[No readable text in "${basename(path)}": ${kind ?? (ext ? `.${ext} file` : 'unknown type')}, ${sizeOf(size)}.`,
    ...(reason ? [`Reason: ${reason}.`] : []),
    'Tell the user what kind of file this is and that its content cannot be read; do not guess it.]',
  ].join(' ')
}

async function readHead(path: string, length: number): Promise<Buffer> {
  const file = await open(path, 'r')
  try {
    const buffer = Buffer.alloc(length)
    let filled = 0
    while (filled < length) {
      const { bytesRead } = await file.read(buffer, filled, length - filled, filled)
      if (bytesRead === 0) break
      filled += bytesRead
    }
    return buffer.subarray(0, filled)
  } finally {
    await file.close()
  }
}

async function plainText(path: string, size: number, charset?: string): Promise<string> {
  if (size <= MAX_TEXT_BYTES) return decodeCsvBuffer(await readFile(path), charset)
  let bytes = await readHead(path, MAX_TEXT_BYTES)
  const utf16 = bytes.subarray(0, 512).includes(0) || bytes[0]! >= 0xfe
  // end on a whole line: half a character at the end would pass for another encoding
  const end = bytes.lastIndexOf(10)
  if (!utf16 && end > 0) bytes = bytes.subarray(0, end)
  return `[Only the first ${sizeOf(MAX_TEXT_BYTES)} of this ${sizeOf(size)} file are shown.]\n${decodeCsvBuffer(bytes, charset)}`
}

// where parsers look for it: some files carry a few bytes before the header
const hasPdfHeader = (head: Buffer) => head.subarray(0, 1024).includes('%PDF-')
const isZip = (head: Buffer) =>
  starts(head, 0x50, 0x4b, 0x03, 0x04) || starts(head, 0x50, 0x4b, 0x05, 0x06)

async function documentText(
  path: string,
  head: Buffer,
  opts: ReadAnyFileOptions,
): Promise<string | null> {
  const bytes = await readFile(path)
  if (hasPdfHeader(head)) {
    const text = await pdfToText(bytes)
    if (!text.trim()) throw new Error('its pages are pictures without a text layer (a scan)')
    return text
  }
  if (isZip(head)) return zipText(bytes, path, opts)
  if (starts(head, 0xd0, 0xcf, 0x11, 0xe0)) return compoundText(bytes, path, opts)
  if (head.subarray(0, 5).toString('latin1') === '{\\rtf') {
    const { convertRtfToDocx } = await import('@genoffice/doc2docx')
    return docxToText(Buffer.from((await convertRtfToDocx(bytes)).docx), { maxChars: MAX_CHARS })
  }
  if (head.subarray(0, 16).toString('latin1') === 'HWP Document Fil') return hangulText(bytes)
  if (starts(head, 0x1f, 0x8b)) {
    const inner = gunzipSync(bytes, { maxOutputLength: MAX_DOCUMENT_BYTES })
    if (isTar(inner)) return listing('TAR archive', tarEntries(inner), opts.charset)
    return isText(inner.subarray(0, HEAD_BYTES))
      ? decodeCsvBuffer(inner.subarray(0, MAX_TEXT_BYTES), opts.charset)
      : null
  }
  if (isTar(head)) return listing('TAR archive', tarEntries(bytes), opts.charset)
  return null
}

const isDocument = (head: Buffer) =>
  hasPdfHeader(head) ||
  isZip(head) ||
  starts(head, 0xd0, 0xcf, 0x11, 0xe0) ||
  starts(head, 0x1f, 0x8b) ||
  head.subarray(0, 5).toString('latin1') === '{\\rtf' ||
  head.subarray(0, 16).toString('latin1') === 'HWP Document Fil' ||
  isTar(head)

/** The text of any file, or a line that says what it is; rejects only where the file cannot be opened. */
export async function readAnyFile(path: string, opts: ReadAnyFileOptions = {}): Promise<string> {
  const { size } = await stat(path)
  const head = await readHead(path, Math.min(size, HEAD_BYTES))
  if (!isDocument(head)) {
    return isText(head)
      ? (await plainText(path, size, opts.charset)).slice(0, MAX_CHARS)
      : described(path, size, head)
  }
  if (size > MAX_DOCUMENT_BYTES) {
    return described(path, size, head, `larger than ${sizeOf(MAX_DOCUMENT_BYTES)}`)
  }
  try {
    const text = await documentText(path, head, opts)
    return text === null ? described(path, size, head) : text.slice(0, MAX_CHARS)
  } catch (err) {
    // a text that only mentions the header, such as source code
    if (hasPdfHeader(head) && head.indexOf('%PDF-') > 0 && isText(head)) {
      return (await plainText(path, size, opts.charset)).slice(0, MAX_CHARS)
    }
    return described(path, size, head, err instanceof Error ? err.message : String(err))
  }
}

import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { sharedPathGrants } from '@genoffice/electron-utils'
import {
  ATTACHMENT_CHANNELS,
  type AttachmentAddResult,
  type AttachmentImageResult,
  type AttachmentReadResult,
} from '../src/index'
import { registerAttachmentsIpc, setAttachmentWorkbookConverter } from '../src/main'

const { handlers, picked, native } = vi.hoisted(() => ({
  handlers: new Map<string, (...args: unknown[]) => unknown>(),
  picked: vi.fn(),
  native: { createFromPath: vi.fn(), createThumbnailFromPath: vi.fn() },
}))

vi.mock('electron', () => ({
  app: { getPath: () => tmpdir(), on: vi.fn(), getName: () => 'test' },
  BrowserWindow: { fromWebContents: () => null, getFocusedWindow: () => null },
  dialog: {},
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) => {
      if (handlers.has(channel)) throw new Error(`second handler for ${channel}`)
      handlers.set(channel, handler)
    },
  },
  nativeImage: native,
}))
vi.mock('@genoffice/electron-utils', async (original) => ({
  ...(await original<typeof import('@genoffice/electron-utils')>()),
  showOpenDialogWithMemory: () => picked(),
}))

const VIEW = 7
const call = async <T>(channel: string, ...args: unknown[]) =>
  (await handlers.get(channel)!({ sender: { id: VIEW } }, ...args)) as T
const drawing = (bytes: number) => ({
  isEmpty: () => false,
  getSize: () => ({ width: 4000, height: 3000 }),
  resize: () => drawing(bytes),
  toPNG: () => Buffer.alloc(bytes),
  toJPEG: () => Buffer.alloc(bytes),
})
const empty = { isEmpty: () => true }

let dir: string
const file = (name: string, content: string | Uint8Array = 'some text') => {
  writeFileSync(join(dir, name), content)
  return join(dir, name)
}

beforeAll(() => {
  // every app registers; the handlers are there once
  registerAttachmentsIpc(() => [undefined])
  registerAttachmentsIpc(() => [join(dir, 'notes', 'open.md')])
})
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'attach-'))
  mkdirSync(join(dir, 'notes'))
  native.createFromPath.mockReturnValue(empty)
  native.createThumbnailFromPath.mockRejectedValue(new Error('no thumbnail'))
})
afterEach(() => {
  sharedPathGrants().release(VIEW)
  rmSync(dir, { recursive: true, force: true })
})

describe('adding', () => {
  it('takes files of any type and refuses folders', async () => {
    const paths = ['a.TXT', 'b.png', 'c.zip', 'd.weird', 'Makefile'].map((name) => file(name))
    picked.mockResolvedValue({ canceled: false, filePaths: [...paths, join(dir, 'notes')] })
    const result = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.pick)
    expect(result.accepted.map(({ name, ext }) => [name, ext])).toEqual([
      ['a.TXT', 'txt'],
      ['b.png', 'png'],
      ['c.zip', 'zip'],
      ['d.weird', 'weird'],
      ['Makefile', ''],
    ])
    expect(result.accepted[0]).toEqual({
      path: paths[0],
      name: 'a.TXT',
      ext: 'txt',
      sizeBytes: 9,
    })
    expect(result.rejected).toEqual([expect.stringContaining('notes: ')])
  })

  it('returns nothing for a cancelled dialog', async () => {
    picked.mockResolvedValue({ canceled: true, filePaths: [] })
    expect(await call(ATTACHMENT_CHANNELS.pick)).toBeNull()
  })

  it('refuses a path the user did not give, and does not make it readable', async () => {
    const path = file('private.txt')
    const result = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.add, [path, 5])
    expect(result.accepted).toEqual([])
    expect(result.rejected).toHaveLength(1)
    for (const channel of [ATTACHMENT_CHANNELS.read, ATTACHMENT_CHANNELS.readImage]) {
      expect(await call(channel, path, 0, 100)).toMatchObject({
        ok: false,
        error: expect.stringContaining('not granted'),
      })
    }
  })

  it('takes the files beside the open document', async () => {
    const path = file('notes/beside.txt')
    const result = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.add, [path])
    expect(result.accepted).toHaveLength(1)
  })

  it('takes pasted content of any type and keeps its name', async () => {
    const bytes = new TextEncoder().encode('from the clipboard')
    const { accepted } = await call<AttachmentAddResult>(
      ATTACHMENT_CHANNELS.addPasted,
      bytes.buffer,
      'eml',
      '../Meeting: notes.eml',
    )
    expect(accepted).toMatchObject([{ name: 'Meeting_ notes.eml', ext: 'eml', sizeBytes: 18 }])
    expect(await call(ATTACHMENT_CHANNELS.read, accepted[0]!.path, 0, 100)).toMatchObject({
      text: 'from the clipboard',
    })
    const nothing = await call<AttachmentAddResult>(
      ATTACHMENT_CHANNELS.addPasted,
      new ArrayBuffer(0),
      'png',
    )
    expect(nothing).toMatchObject({ accepted: [], rejected: [expect.any(String)] })
  })
})

describe('pictures', () => {
  it('in a format no model takes are sent as JPEG', async () => {
    native.createThumbnailFromPath.mockResolvedValue(drawing(10))
    const path = file('photo.HEIC')
    sharedPathGrants().grant(VIEW, [path])
    const { accepted } = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.add, [path])
    expect(accepted).toMatchObject([{ name: 'photo.jpg', ext: 'jpg', sizeBytes: 10 }])
    const image = await call<AttachmentImageResult>(
      ATTACHMENT_CHANNELS.readImage,
      accepted[0]!.path,
    )
    expect(image).toEqual({
      ok: true,
      mime: 'image/jpeg',
      base64: readFileSync(accepted[0]!.path).toString('base64'),
    })
  })

  it('too large to send are made smaller', async () => {
    native.createFromPath.mockReturnValue(drawing(20))
    const path = file('big.png', new Uint8Array(6 * 1024 * 1024))
    sharedPathGrants().grant(VIEW, [path])
    const { accepted } = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.add, [path])
    expect(accepted).toMatchObject([{ name: 'big.png', ext: 'png', sizeBytes: 20 }])
    expect(accepted[0]!.path).not.toBe(path)
  })

  it('that cannot be drawn are attached as files', async () => {
    const paths = [file('raw.nef'), file('big.jpg', new Uint8Array(6 * 1024 * 1024))]
    sharedPathGrants().grant(VIEW, paths)
    const { accepted } = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.add, paths)
    expect(accepted.map(({ name, ext }) => [name, ext])).toEqual([
      ['raw.nef', 'nef'],
      ['big.jpg', ''],
    ])
  })
})

describe('reading', () => {
  it('pages through the text of a file', async () => {
    const path = file('long.txt', 'abcdefghij')
    sharedPathGrants().grant(VIEW, [path])
    expect(await call(ATTACHMENT_CHANNELS.read, path, 4, 3)).toEqual({
      ok: true,
      name: 'long.txt',
      text: 'efg',
      totalChars: 10,
      offset: 4,
    })
  })

  it('reads a file again once it has changed', async () => {
    const path = file('live.txt', 'one')
    sharedPathGrants().grant(VIEW, [path])
    await call(ATTACHMENT_CHANNELS.read, path, 0, 100)
    file('live.txt', 'two and more')
    expect(await call(ATTACHMENT_CHANNELS.read, path, 0, 100)).toMatchObject({
      text: 'two and more',
    })
  })

  it('hands old workbooks to the spreadsheet engine', async () => {
    const convert = vi.fn(async () => {
      throw new Error('engine says no')
    })
    setAttachmentWorkbookConverter(convert)
    const xls = join(
      import.meta.dirname,
      '../../../apps/sheets/native/xlsx-engine/tests/fixtures/biff8-1252.xls',
    )
    sharedPathGrants().grant(VIEW, [xls])
    const read = await call<AttachmentReadResult>(ATTACHMENT_CHANNELS.read, xls, 0, 1000)
    expect(convert).toHaveBeenCalledWith(xls, expect.stringMatching(/workbook\.xlsx$/))
    expect(read.text).toContain('engine says no')
  })
})

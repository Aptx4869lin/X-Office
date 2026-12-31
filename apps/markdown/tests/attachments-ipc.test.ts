import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sharedPathGrants } from '@genoffice/electron-utils'
import {
  ATTACHMENT_CHANNELS,
  type AttachmentAddResult,
  type AttachmentReadResult,
} from '../src/shared/attachments'

const handlers = new Map<string, (...args: unknown[]) => unknown>()
const picked = vi.fn()

vi.mock('electron', () => ({
  app: { getPath: () => tmpdir(), on: vi.fn(), getName: () => 'test' },
  BrowserWindow: { fromWebContents: () => null, getFocusedWindow: () => null },
  dialog: {},
  ipcMain: {
    handle: (channel: string, handler: (...args: unknown[]) => unknown) =>
      handlers.set(channel, handler),
  },
}))
vi.mock('@genoffice/electron-utils', async (original) => ({
  ...(await original<typeof import('@genoffice/electron-utils')>()),
  showOpenDialogWithMemory: () => picked(),
}))

const VIEW = 7
const call = async <T>(channel: string, ...args: unknown[]) =>
  (await handlers.get(channel)!({ sender: { id: VIEW } }, ...args)) as T

describe('attachments of the AI panel', () => {
  let dir: string
  const file = (name: string, content: string | Uint8Array = 'some text') => {
    writeFileSync(join(dir, name), content)
    return join(dir, name)
  }

  beforeEach(async () => {
    dir = mkdtempSync(join(tmpdir(), 'md-attach-'))
    mkdirSync(join(dir, 'notes'))
    const { registerAttachmentsIpc } = await import('../src/main/attachments')
    registerAttachmentsIpc(() => join(dir, 'notes', 'open.md'))
  })
  afterEach(() => {
    sharedPathGrants().release(VIEW)
    rmSync(dir, { recursive: true, force: true })
  })

  it('sorts what the dialog returns into files, pictures and refusals', async () => {
    const paths = [file('a.TXT'), file('b.png', new Uint8Array([1, 2])), file('c.zip')]
    picked.mockResolvedValue({ canceled: false, filePaths: paths })
    const result = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.pick)
    expect(result.files).toEqual([{ path: paths[0], name: 'a.TXT', ext: 'txt', sizeBytes: 9 }])
    expect(result.pictures).toMatchObject([{ name: 'b.png', mime: 'image/png' }])
    expect([...result.pictures[0]!.bytes]).toEqual([1, 2])
    expect(result.rejected).toHaveLength(1)
    expect(result.rejected[0]).toContain('c.zip')
  })

  it('returns nothing for a cancelled dialog', async () => {
    picked.mockResolvedValue({ canceled: true, filePaths: [] })
    expect(await call(ATTACHMENT_CHANNELS.pick)).toBeNull()
  })

  it('pages through the text of a file the user gave', async () => {
    const path = file('long.txt', 'abcdefghij')
    sharedPathGrants().grant(VIEW, [path])
    expect(await call(ATTACHMENT_CHANNELS.read, path, 4, 3)).toEqual({
      ok: true,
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

  it('serves no path the user did not give', async () => {
    const path = file('private.txt')
    const read = await call<AttachmentReadResult>(ATTACHMENT_CHANNELS.read, path, 0, 100)
    expect(read.ok).toBe(false)
    expect(await call(ATTACHMENT_CHANNELS.add, [path, 5])).toEqual({
      files: [],
      pictures: [],
      rejected: [],
    })
  })

  it('serves the files beside the open document', async () => {
    const path = file('notes/beside.txt')
    const result = await call<AttachmentAddResult>(ATTACHMENT_CHANNELS.add, [path])
    expect(result.files).toHaveLength(1)
  })
})

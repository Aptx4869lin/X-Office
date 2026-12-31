import { describe, expect, it, vi } from 'vitest'
import { addGivenFiles, attachedFilesText, type AttachmentMeta } from '../src/index'

const meta = (name: string): AttachmentMeta => ({ path: `/${name}`, name, ext: '', sizeBytes: 1 })

describe('dropped and pasted files', () => {
  it('go by path where they have one and by content where not', async () => {
    const api = {
      getPathForFile: (file: File) => (file.name === 'local.zip' ? '/local.zip' : ''),
      addAttachmentPaths: vi.fn(async () => ({ accepted: [meta('local.zip')], rejected: [] })),
      addPastedFile: vi.fn(async (_: ArrayBuffer, __: string, name = '') => ({
        accepted: [meta(name)],
        rejected: [],
      })),
    }
    const result = await addGivenFiles(api, [
      new File(['1'], 'local.zip'),
      new File(['2'], 'image.png', { type: 'image/jpeg' }),
      new File(['3'], 'mail.EML'),
      new File(['4'], 'README'),
    ])
    expect(api.addAttachmentPaths).toHaveBeenCalledWith(['/local.zip'])
    expect(api.addPastedFile.mock.calls.map((call) => call.slice(1))).toEqual([
      ['jpg', 'image.png'],
      ['eml', 'mail.EML'],
      ['', 'README'],
    ])
    expect(result.accepted).toHaveLength(4)
  })
})

describe('the text of files in one request', () => {
  const texts: Record<string, string> = { '/short': 'ab', '/long': 'x'.repeat(100) }
  const api = {
    // hands out at most 10 characters at a time, as the main process has a limit of its own
    readAttachment: async (path: string, offset: number, maxChars: number) => {
      const text = texts[path]
      if (text === undefined) return { ok: false, error: 'gone' }
      return {
        ok: true,
        totalChars: text.length,
        offset,
        text: text.slice(offset, offset + Math.min(maxChars, 10)),
      }
    },
  }

  it('shares out the limit and says what is left out', async () => {
    const text = await attachedFilesText(api, [meta('short'), meta('long')], 40)
    expect(text).toContain('----- short -----\nab')
    expect(text).toContain(`----- long (the first 38 of 100 characters) -----\n${'x'.repeat(38)}\n`)
  })

  it('names a file that cannot be read, and is empty without files', async () => {
    expect(await attachedFilesText(api, [meta('lost')], 40)).toContain(
      'lost (could not be read: gone)',
    )
    expect(await attachedFilesText(api, [], 40)).toBe('')
  })
})

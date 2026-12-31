import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import * as CFB from 'cfb'
import JSZip from 'jszip'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { readAnyFile, type ReadAnyFileOptions } from '../src/any-file'

let dir: string
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'any-file-'))
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const read = (name: string, content: string | Uint8Array, opts?: ReadAnyFileOptions) => {
  writeFileSync(join(dir, name), content)
  return readAnyFile(join(dir, name), opts)
}
const zipped = async (files: Record<string, string | Uint8Array>) => {
  const zip = new JSZip()
  for (const [name, content] of Object.entries(files)) zip.file(name, content)
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}
const noise = Uint8Array.from({ length: 4000 }, (_, i) => (i * 7919 + (i >> 3) * 31) & 255)

describe('plain text', () => {
  it('is read whatever the file is called', async () => {
    for (const name of ['a.yaml', 'b.weird', 'Dockerfile', 'c.docx', 'd.zip']) {
      expect(await read(name, 'key: värde\n')).toBe('key: värde\n')
    }
    expect(await read('empty.txt', '')).toBe('')
  })

  it('is read in the encoding it has', async () => {
    const gbk = Uint8Array.from([0xc4, 0xe3, 0xba, 0xc3, 0xa3, 0xac, 0xca, 0xc0, 0xbd, 0xe7])
    expect(await read('gbk.txt', gbk, { charset: 'gb18030' })).toBe('你好，世界')
    const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from('报告 total', 'utf16le')])
    expect(await read('utf16.txt', utf16)).toBe('报告 total')
    expect(await read('bare16.txt', Buffer.from('plain words', 'utf16le'))).toBe('plain words')
  })

  it('that mentions a file header is still text', async () => {
    const source = "const MAGIC = '%PDF-1.7'\n"
    expect(await read('magic.js', source)).toBe(source)
  })

  it('is cut at whole lines when it is very large', async () => {
    const text = await read('huge.log', '日志 line\n'.repeat(2_000_000))
    expect(text).toMatch(/^\[Only the first 20\.0 MB of this /)
    expect(text).not.toContain('\ufffd')
    expect(text.slice(60, 200)).toContain('日志 line')
  })
})

describe('documents', () => {
  it('are recognised by content, not by name', async () => {
    const docx = await zipped({
      'word/document.xml':
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Hello docx</w:t></w:r></w:p></w:body></w:document>',
    })
    expect(await read('renamed.bin', docx)).toContain('Hello docx')
    expect(await read('note.rtf', '{\\rtf1\\ansi Hello {\\b rich} text\\par}')).toContain(
      'Hello rich text',
    )
  })

  it('in OpenDocument, EPUB, Visio and HWPX are read', async () => {
    const odt = await zipped({
      mimetype: 'application/vnd.oasis.opendocument.text',
      'META-INF/manifest.xml': '<m/>',
      'content.xml':
        '<office:text><text:p>One &amp; two</text:p><text:p>Three</text:p></office:text>',
    })
    expect(await read('a.odt', odt)).toBe('One & two\nThree')
    const ods = await zipped({
      'META-INF/manifest.xml': '<m/>',
      'content.xml':
        '<table:table-row><table:table-cell><text:p>A</text:p></table:table-cell><table:table-cell><text:p>7</text:p></table:table-cell></table:table-row>',
    })
    expect(await read('a.ods', ods)).toBe('A\t7')
    const epub = await zipped({
      'META-INF/container.xml': '<c/>',
      'content.opf': '<p/>',
      'ch10.xhtml': '<style>p{}</style><p>Last</p>',
      'ch2.xhtml': '<h1>First</h1>',
    })
    expect(await read('a.epub', epub)).toBe('First\n\nLast')
    const vsdx = await zipped({
      'visio/document.xml': '<d/>',
      'visio/pages/page1.xml': '<Shape><Text>Start</Text></Shape><Shape><Text>End</Text></Shape>',
    })
    expect(await read('a.vsdx', vsdx)).toBe('Start\nEnd')
    const hwpx = await zipped({ 'Contents/section0.xml': '<hp:p><hp:t>한글</hp:t></hp:p>' })
    expect(await read('a.hwpx', hwpx)).toBe('한글')
  })

  it('from an Outlook message are its people, subject and body', async () => {
    const file = CFB.utils.cfb_new()
    const add = (id: string, value: string) =>
      CFB.utils.cfb_add(file, `/__substg1.0_${id}001F`, Buffer.from(value, 'utf16le'))
    CFB.utils.cfb_add(file, '/__properties_version1.0', Buffer.alloc(32))
    add('0C1A', 'Ana')
    add('0037', 'Lunch')
    add('1000', 'At noon?')
    const bytes = CFB.write(file, { type: 'buffer' }) as Buffer
    expect(await read('a.msg', bytes)).toBe('From: Ana\nSubject: Lunch\n\nAt noon?')
  })
})

describe('archives', () => {
  it('list their files and show the text ones', async () => {
    const zip = await zipped({ 'src/main.go': 'package main', 'logo.png': noise })
    const text = await read('a.zip', zip)
    expect(text).toContain('[ZIP archive with 2 files]')
    expect(text).toContain('===== src/main.go =====\npackage main')
    expect(text).toContain('logo.png')
    expect(text).not.toContain('===== logo.png')
  })

  it('do not inflate a bomb', async () => {
    const zip = await zipped({ 'zeros.txt': 'a'.repeat(30 * 1024 * 1024) })
    expect((await read('bomb.zip', zip)).length).toBeLessThan(1_100_000)
  })

  it('packed with gzip are opened too', async () => {
    expect(await read('a.log.gz', gzipSync('one line'))).toBe('one line')
    const header = Buffer.alloc(512)
    header.write('notes/a.txt', 0)
    header.write('00000000005', 124)
    header.write('0', 156)
    header.write('ustar', 257)
    const tar = Buffer.concat([header, Buffer.from('hello'), Buffer.alloc(507 + 1024)])
    expect(await read('a.tgz', gzipSync(tar))).toContain('===== notes/a.txt =====\nhello')
  })
})

describe('files without text', () => {
  it('are described instead of failing', async () => {
    expect(await read('blob.dat', noise)).toMatch(/^\[No readable text in "blob\.dat": \.dat file/)
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from('ftypmp42'), noise])
    expect(await read('clip.mp4', mp4)).toContain('video or audio')
  })

  it('say why a damaged document or an unconverted workbook cannot be read', async () => {
    expect(await read('bad.pdf', '%PDF-1.7 nothing here')).toMatch(/bad\.pdf.*Reason: /)
    expect(await read('bad.zip', Buffer.from('PK\x03\x04broken'))).toContain('Reason: ')
  })

  it('do not hide a missing file', async () => {
    await expect(readAnyFile(join(dir, 'missing.txt'))).rejects.toThrow('ENOENT')
  })
})

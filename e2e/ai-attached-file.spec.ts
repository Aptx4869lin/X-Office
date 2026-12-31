/**
 * Files of any type given to the AI panel: chosen in the dialog, dropped or
 * pasted, they go with the message and the assistant gets their text. The panels
 * share one implementation; these are the apps that wire it in differently.
 */
import { test, expect, type Page } from '@playwright/test'
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import JSZip from 'jszip'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { onePage } from '../apps/whiteboard/tests/one-page'
import { closeAndSaveVideo, launchShell, screenshotPath, waitForPageWithUrl } from './helpers'

const NAME = 'ai-attached-file'
const XLS = resolve(__dirname, '../apps/sheets/native/xlsx-engine/tests/fixtures/biff8-1252.xls')
const PIXEL =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

/** the event an OS drop or file paste fires, carrying a File that has a real path */
async function give(page: Page, kind: 'drop' | 'paste', path: string): Promise<void> {
  await page.evaluate(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.id = 'e2e-file'
    document.body.append(input)
  })
  await page.setInputFiles('#e2e-file', path)
  await page.evaluate((type) => {
    const input = document.querySelector<HTMLInputElement>('#e2e-file')!
    const data = new DataTransfer()
    data.items.add(input.files![0]!)
    input.remove()
    const init = { bubbles: true, cancelable: true }
    document
      .querySelector('.ai-composer textarea')!
      .dispatchEvent(
        type === 'drop'
          ? new DragEvent('drop', { ...init, dataTransfer: data })
          : new ClipboardEvent('paste', { ...init, clipboardData: data }),
      )
  }, kind)
}

const pdfFile = async (text: string) => {
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  pdf.addPage([400, 300]).drawText(text, { x: 30, y: 230, size: 14, font })
  return pdf.save()
}

/** the app with a document open, a stubbed model and a dialog that answers with these files */
async function start(app: string, document: string, content: string | Uint8Array) {
  const dir = await mkdtemp(join(tmpdir(), 'genoffice-attach-'))
  // apart from the document: files beside it may be read without being given
  const docs = await mkdtemp(join(tmpdir(), 'genoffice-attach-doc-'))
  const userDataDir = await mkdtemp(join(tmpdir(), 'genoffice-attach-user-'))
  const at = (name: string) => join(dir, name)
  await writeFile(at('report.pdf'), await pdfFile('Quarterly revenue 4711'))
  const zip = new JSZip()
  zip.file('src/main.go', 'package archived4712')
  await writeFile(at('archive.zip'), await zip.generateAsync({ type: 'uint8array' }))
  await copyFile(XLS, at('old.xls'))
  await writeFile(at('data.weird'), Buffer.from([0, 1, 2, 3, 0xff, 0xfe, 0, 0, 9, 0x80]))
  await writeFile(at('photo.png'), Buffer.from(PIXEL, 'base64'))
  await writeFile(at('dropped.rs'), 'fn dropped4713() {}')
  await writeFile(at('pasted.csv'), 'a,b')
  await writeFile(join(docs, document), content)
  await writeFile(
    join(userDataDir, 'ai-settings.json'),
    JSON.stringify({
      provider: 'openai',
      providers: { openai: { apiKey: 'sk-e2e-test', model: 'gpt-6.1-terra' } },
    }),
  )
  const video = `${NAME}-${app}`
  const launched = await launchShell({
    onboardingSeen: true,
    videoDir: video,
    openFile: join(docs, document),
    userDataDir,
  })
  // no request leaves the app: with tools, the first ones are answered by reading every file
  await launched.app.evaluate(({ ipcMain, dialog }, filePaths) => {
    const g = globalThis as unknown as { __sent: string[] }
    g.__sent = []
    dialog.showOpenDialog = (async () => ({
      canceled: false,
      filePaths,
    })) as typeof dialog.showOpenDialog
    ipcMain.removeHandler('ai:stream')
    ipcMain.handle(
      'ai:stream',
      (event, request: { requestId: string; tools?: { name: string }[]; messages: unknown[] }) => {
        g.__sent.push(JSON.stringify(request))
        const tools = request.tools?.some(({ name }) => name === 'read_attachment')
        const answered = JSON.stringify(request.messages.at(-1)).includes('File report.pdf')
        const send = (chunk: object) =>
          event.sender.send('ai:stream-chunk', { requestId: request.requestId, ...chunk })
        setTimeout(() => {
          if (tools && !answered) {
            for (let index = 0; index < 5; index++) {
              send({
                type: 'tool-call',
                toolCall: { id: `call-${index}`, name: 'read_attachment', input: { index } },
              })
            }
            send({ type: 'done', stopReason: 'tool_use' })
          } else {
            send({ type: 'delta', text: tools ? 'Read it.' : '{"answer":"Read it.","groups":[]}' })
            send({ type: 'done', stopReason: 'end_turn' })
          }
        }, 10)
      },
    )
  }, ['report.pdf', 'archive.zip', 'old.xls', 'data.weird', 'photo.png'].map(at))
  const page = await waitForPageWithUrl(launched.app, `://${app}/`)
  return {
    at,
    page,
    composer: page.locator('.ai-composer textarea'),
    cards: page.locator('.ai-composer .ai-attachment-card'),
    sent: () => launched.app.evaluate(() => (globalThis as unknown as { __sent: string[] }).__sent),
    shot: (what: string) => page.screenshot({ path: screenshotPath(`${video}-${what}`) }),
    close: async () => {
      await closeAndSaveVideo(launched, video)
      for (const each of [dir, docs, userDataDir]) await rm(each, { recursive: true, force: true })
    },
  }
}

type Started = Awaited<ReturnType<typeof start>>

async function attach({ at, page, cards, shot }: Started) {
  await page.locator('.ai-plus-btn').click()
  await page.locator('.ai-plus-pop .ai-plus-item').first().click()
  await expect(cards).toHaveCount(4)
  await expect(page.locator('.ai-composer .ai-picture')).toHaveCount(1)
  await expect(page.locator('.ai-pictures-notice')).toHaveCount(0)
  await give(page, 'drop', at('dropped.rs'))
  await expect(cards).toHaveCount(5)
  await give(page, 'paste', at('pasted.csv'))
  await expect(cards).toHaveCount(6)
  // the same file twice is one attachment
  await give(page, 'drop', at('dropped.rs'))
  await shot('composer')
  await expect(cards).toHaveCount(6)
  await cards.last().getByRole('button').click()
  await expect(cards).toHaveCount(5)
}

async function ask({ page, composer, cards, shot }: Started, what: string) {
  await composer.fill('What is the revenue?')
  await composer.press('Enter')
  await expect(page.locator('.ai-msg-assistant').last()).toContainText('Read it.', {
    timeout: 20_000,
  })
  await expect(cards).toHaveCount(0)
  await expect(page.locator('.ai-msg-user').last().locator('.ai-attachment-card')).toHaveCount(5)
  await shot(what)
}

function expectRead(request: string) {
  expect(request).toContain('Quarterly revenue 4711')
  expect(request).toContain('package archived4712')
  expect(request).toContain('fn dropped4713() {}')
  expect(request).toContain('No readable text in')
  expect(request).not.toContain('Reason: ')
  expect(request).not.toContain('pasted.csv')
}

test('Markdown: files are attached, sent and read', async () => {
  test.setTimeout(180_000)
  const app = await start('markdown', 'notes.md', '# Notes\n')
  try {
    await expect(app.composer).toBeVisible({ timeout: 30_000 })
    await attach(app)
    await ask(app, 'sent')
    const [first, second] = await app.sent()
    expect(first).toContain('0 | report.pdf')
    expect(first).toContain('4 | dropped.rs')
    expect(first).not.toContain('pasted.csv')
    expect(first).toContain('image/png')
    expectRead(second!)
  } finally {
    await app.close()
  }
})

test('PDF: files are read with the whole document and with the selection only', async () => {
  test.setTimeout(180_000)
  const app = await start('pdf', 'open.pdf', await pdfFile('The open document'))
  const { page } = app
  try {
    await expect(page.locator('.pdf-page').first()).toBeVisible({ timeout: 30_000 })
    await expect(app.composer).toBeVisible()
    await attach(app)
    await ask(app, 'sent')
    expectRead((await app.sent())[1]!)

    await page.locator('.ribbon-tab', { hasText: /^View$/ }).click()
    await page.getByRole('button', { name: 'Select region for AI', exact: true }).click()
    const box = (await page.locator('.pdf-page').first().boundingBox())!
    await page.mouse.move(box.x + 20, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(box.x + 200, box.y + 100, { steps: 5 })
    await page.mouse.up()
    await page.locator('.ai-scope-only-btn').click()
    await attach(app)
    await ask(app, 'selection')
    const [, , scoped, read] = await app.sent()
    expect(scoped).toContain('Selection-only request')
    expect(scoped).toContain('0 | report.pdf')
    expectRead(read!)
  } finally {
    await app.close()
  }
})

test('Whiteboard: the text of the files goes with the request, and with the next one', async () => {
  test.setTimeout(180_000)
  const app = await start('whiteboard', 'plan.whiteboard', JSON.stringify(onePage([])))
  const { page, composer } = app
  try {
    await expect(page.locator('.whiteboard-ai')).toBeAttached({ timeout: 30_000 })
    if (await page.locator('.whiteboard-ai').isHidden())
      await page.getByRole('button', { name: 'Genspark' }).click()
    await attach(app)
    await ask(app, 'sent')
    const [first] = await app.sent()
    expectRead(first!)
    expect(first).toContain('image/png')

    await composer.fill('And the costs?')
    await composer.press('Enter')
    await expect(page.locator('.ai-msg-assistant')).toHaveCount(2)
    await expect(page.locator('.ai-msg-assistant').last()).toContainText('Read it.')
    expectRead((await app.sent())[1]!)
  } finally {
    await app.close()
  }
})

const DOCUMENTS = {
  docs: ['open.docx', 'assets/justify-pagegap-fr.docx'],
  sheets: ['open.csv', ''],
  slides: ['open.pptx', '../packages/pptx-engine/tests/fixtures/01_standard_business.pptx'],
  html: ['open.html', ''],
} as const

// these panels keep pictures and files in one list
for (const [name, [document, fixture]] of Object.entries(DOCUMENTS)) {
  test(`${name}: files of any type are attached, sent and read`, async () => {
    test.setTimeout(180_000)
    const content = fixture ? await readFile(resolve(__dirname, fixture)) : 'Open,page\n1,2\n'
    const app = await start(name, document, content)
    const { at, page, composer, sent, shot } = app
    try {
      await expect(composer).toBeVisible({ timeout: 60_000 })
      await page.locator('.ai-plus-btn').click()
      await page.locator('.ai-plus-pop .ai-plus-item').first().click()
      const box = page.locator('.ai-composer')
      for (const file of ['report.pdf', 'archive.zip', 'old.xls', 'data.weird'])
        await expect(box.locator('.ai-attachment-card', { hasText: file })).toHaveCount(1)
      await give(page, 'drop', at('dropped.rs'))
      await expect(box.locator('.ai-attachment-card', { hasText: 'dropped.rs' })).toHaveCount(1)
      await give(page, 'paste', at('pasted.csv'))
      await expect(box.locator('.ai-attachment-card', { hasText: 'pasted.csv' })).toHaveCount(1)
      await shot('composer')
      await composer.fill('What is the revenue?')
      await composer.press('Enter')
      await expect(page.locator('.ai-msg-assistant').last()).toContainText('Read it.', {
        timeout: 20_000,
      })
      await shot('sent')
      const [first, second] = await sent()
      expect(first).toContain('dropped.rs')
      expect(first).toContain('pasted.csv')
      expect(first).toContain('image/png')
      expect(second).toContain('Quarterly revenue 4711')
      expect(second).toContain('package archived4712')
      expect(second).toContain('No readable text in')
      expect(second).not.toContain('Reason: ')
    } finally {
      await app.close()
    }
  })
}

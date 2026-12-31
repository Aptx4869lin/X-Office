/**
 * Files given to the AI panel of the Markdown app: chosen in the dialog, dropped
 * or pasted, they go with the message and the assistant reads their text.
 */
import { test, expect, type Page } from '@playwright/test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { closeAndSaveVideo, launchShell, screenshotPath, waitForPageWithUrl } from './helpers'

const NAME = 'markdown-ai-attached-file'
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
      .querySelector('.ai-input-box textarea')!
      .dispatchEvent(
        type === 'drop'
          ? new DragEvent('drop', { ...init, dataTransfer: data })
          : new ClipboardEvent('paste', { ...init, clipboardData: data }),
      )
  }, kind)
}

test('files are attached, sent and read', async () => {
  test.setTimeout(180_000)
  const dir = await mkdtemp(join(tmpdir(), 'genoffice-md-attach-'))
  const docs = await mkdtemp(join(tmpdir(), 'genoffice-md-attach-doc-'))
  const userDataDir = await mkdtemp(join(tmpdir(), 'genoffice-md-attach-user-'))
  const at = (name: string) => join(dir, name)
  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  pdf.addPage([400, 300]).drawText('Quarterly revenue 4711', { x: 30, y: 230, size: 14, font })
  await writeFile(at('report.pdf'), await pdf.save())
  await writeFile(at('dropped.txt'), 'dropped text')
  await writeFile(at('pasted.csv'), 'a,b')
  await writeFile(at('photo.png'), Buffer.from(PIXEL, 'base64'))
  await writeFile(at('archive.zip'), 'x')
  await writeFile(join(docs, 'notes.md'), '# Notes\n')
  await writeFile(
    join(userDataDir, 'ai-settings.json'),
    JSON.stringify({
      provider: 'openai',
      providers: { openai: { apiKey: 'sk-e2e-test', model: 'gpt-6.1-terra' } },
    }),
  )
  const launched = await launchShell({
    onboardingSeen: true,
    videoDir: NAME,
    openFile: join(docs, 'notes.md'),
    userDataDir,
  })
  try {
    // no request leaves the app: the first is answered with a call that reads the first file
    await launched.app.evaluate(
      ({ ipcMain, dialog }, filePaths) => {
        const g = globalThis as unknown as { __sent: string[] }
        g.__sent = []
        dialog.showOpenDialog = (async () => ({
          canceled: false,
          filePaths,
        })) as typeof dialog.showOpenDialog
        ipcMain.removeHandler('ai:stream')
        ipcMain.handle('ai:stream', (event, request: { requestId: string }) => {
          g.__sent.push(JSON.stringify(request))
          const first = g.__sent.length === 1
          const send = (chunk: object) =>
            event.sender.send('ai:stream-chunk', { requestId: request.requestId, ...chunk })
          setTimeout(() => {
            if (first) {
              send({
                type: 'tool-call',
                toolCall: { id: 'call-1', name: 'read_attachment', input: { index: 0 } },
              })
              send({ type: 'done', stopReason: 'tool_use' })
            } else {
              send({ type: 'delta', text: 'Read it.' })
              send({ type: 'done', stopReason: 'end_turn' })
            }
          }, 10)
        })
      },
      [at('report.pdf'), at('photo.png'), at('archive.zip')],
    )
    const sent = () =>
      launched.app.evaluate(() => (globalThis as unknown as { __sent: string[] }).__sent)

    const page = await waitForPageWithUrl(launched.app, '://markdown/')
    const composer = page.locator('.ai-input-box textarea')
    await expect(composer).toBeVisible({ timeout: 30_000 })
    const cards = page.locator('.ai-composer .ai-attachment-card')

    await page.locator('.ai-plus-btn').click()
    await page.locator('.ai-plus-pop .ai-plus-item').first().click()
    await expect(cards).toHaveCount(1)
    await expect(page.locator('.ai-composer .ai-picture')).toHaveCount(1)
    await expect(page.locator('.ai-pictures-notice')).toContainText('archive.zip')

    await give(page, 'drop', at('dropped.txt'))
    await expect(cards).toHaveCount(2)
    await give(page, 'paste', at('pasted.csv'))
    await expect(cards).toHaveCount(3)
    // the same file twice is one attachment
    await give(page, 'drop', at('dropped.txt'))
    await page.screenshot({ path: screenshotPath(`${NAME}-composer`) })
    await expect(cards).toHaveCount(3)
    await cards.last().getByRole('button').click()
    await expect(cards).toHaveCount(2)

    await composer.fill('What is the revenue?')
    await composer.press('Enter')
    await expect(page.locator('.ai-msg-assistant').last()).toContainText('Read it.')
    await expect(cards).toHaveCount(0)
    await expect(page.locator('.ai-msg-user .ai-attachment-card')).toHaveCount(2)
    const [first, second] = await sent()
    expect(first).toContain('0 | report.pdf')
    expect(first).toContain('1 | dropped.txt')
    expect(first).not.toContain('pasted.csv')
    expect(first).toContain('image/png')
    expect(second).toContain('Quarterly revenue 4711')
    await page.screenshot({ path: screenshotPath(`${NAME}-sent`) })
  } finally {
    await closeAndSaveVideo(launched, NAME)
    for (const each of [dir, docs, userDataDir]) await rm(each, { recursive: true, force: true })
  }
})

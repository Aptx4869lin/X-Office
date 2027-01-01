/**
 * Notion from sign-in to an edit, against a stand-in for its MCP server and its
 * website: nothing leaves this computer.
 */
import { test, expect, type Page } from '@playwright/test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { launchShell, screenshotPath, waitForPageWithUrl, type LaunchedApp } from './helpers'

const PAGE_ID = '0123456789abcdef0123456789abcdef'
const UPDATE = {
  page_id: PAGE_ID,
  command: 'update_content',
  content_updates: [{ old_str: 'Buy tea.', new_str: 'Buy tea.\nBuy milk.' }],
}

async function launch(server: string, userDataDir: string): Promise<LaunchedApp> {
  const launched = await launchShell({
    videoDir: 'notion',
    onboardingSeen: true,
    userDataDir,
    env: { NOTION_TEST_SERVER: server },
  })
  await launched.app.evaluate(
    ({ ipcMain, session, shell }, { id, update }) => {
      // the user's browser, agreeing at once
      shell.openExternal = async (url) => void fetch(url)
      session
        .fromPartition('persist:notion')
        .protocol.handle(
          'https',
          ({ url }) =>
            new Response(
              `<title>Plan</title><body style="background:#def"><h1>${new URL(url).pathname}</h1><a href="https://www.notion.so/Plan-${id}">Plan</a>`,
              { headers: { 'content-type': 'text/html' } },
            ),
        )
      // the model: one edit, then an answer
      const sent: string[] = []
      ;(globalThis as unknown as { __sent: string[] }).__sent = sent
      ipcMain.removeHandler('ai:stream')
      ipcMain.handle(
        'ai:stream',
        (event, request: { requestId: string; messages: unknown[]; system: string }) => {
          sent.push(JSON.stringify(request))
          const answered = JSON.stringify(request.messages.at(-1)).includes('tool')
          const send = (chunk: object) =>
            event.sender.send('ai:stream-chunk', { requestId: request.requestId, ...chunk })
          setTimeout(() => {
            if (answered) send({ type: 'delta', text: 'Finished.' })
            else
              send({
                type: 'tool-call',
                toolCall: { id: `call-${sent.length}`, name: 'notion-update-page', input: update },
              })
            send({ type: 'done', stopReason: answered ? 'end_turn' : 'tool_use' })
          }, 10)
        },
      )
    },
    { id: PAGE_ID, update: UPDATE },
  )
  return launched
}

const openSettings = ({ app }: LaunchedApp) =>
  app.evaluate(({ webContents }) => {
    for (const contents of webContents.getAllWebContents())
      contents.send('home:open-settings', { section: 'integrations' })
  })

async function ask(page: Page, question: string): Promise<void> {
  await page.locator('.ai-input-box textarea').fill(question)
  await page.locator('.ai-send-btn').click()
}

test('connects Notion, asks before an edit, and shows Notion beside the AI', async () => {
  const { startFakeNotion } = await import('../packages/notion/tests/fake-notion.mjs')
  const fake = await startFakeNotion()
  const edits = () => fake.state.calls.filter(({ name }) => name === 'notion-update-page').length
  const userDataDir = await mkdtemp(join(tmpdir(), 'genoffice-notion-'))
  await writeFile(
    join(userDataDir, 'ai-settings.json'),
    JSON.stringify({
      provider: 'openai',
      providers: { openai: { apiKey: 'sk-e2e-test', model: 'gpt-6.1-terra' } },
    }),
  )
  let launched = await launch(fake.url, userDataDir)
  try {
    const home = launched.page
    await home.locator('.account-btn').waitFor()
    await openSettings(launched)
    const card = home.locator('.ntn-settings')
    await card.locator('.ntn-primary').click()
    await expect(card.locator('.ntn-connected')).toContainText('ada@example.com · Lab')
    await home.screenshot({ path: screenshotPath('notion-settings') })
    await home.keyboard.press('Escape')

    // Ask AI on Home, with no file starred
    await home.locator('.nav-item', { hasText: 'Ask' }).click()
    await ask(home, 'Add milk')
    const approval = home.locator('.ntn-card')
    await expect(approval).toContainText('The AI wants to edit: Plan')
    await expect(approval.locator('.ntn-cut')).toHaveText(/Buy tea\./)
    await home.screenshot({ path: screenshotPath('notion-approval') })
    expect(edits()).toBe(0)
    await approval.getByRole('button', { name: "Don't change" }).click()
    await expect(home.locator('.kb-ask-assistant').last()).toContainText('Finished.')
    expect(edits()).toBe(0)
    await expect(home.locator('.kb-ask-action')).toHaveCount(2)
    // the first answer puts the conversation in the list, and a new one leaves it there
    await expect(home.locator('.kb-ask-thread-chip')).toHaveText(/Add milk/)
    await home.locator('.kb-ask-thread-new').click()
    await expect(home.locator('.kb-ask-assistant')).toHaveCount(0)
    await expect(home.locator('.kb-ask-thread-chip')).toHaveCount(1)

    // the tab
    await home.locator('.nav-item', { hasText: 'Notion' }).click()
    const tab = await waitForPageWithUrl(launched.app, 'mode=notion')
    const site = await waitForPageWithUrl(launched.app, 'https://www.notion.so/')
    await site.locator('a').click()
    await expect(tab.locator('.ntn-page')).toHaveText('This page: Plan')
    await expect(home.locator('.tab-item', { hasText: 'Plan' })).toBeVisible()
    const room = (await tab.locator('.ntn-room').boundingBox())!
    expect(room.width).toBeGreaterThan(400)
    expect(await site.evaluate(() => [innerWidth, innerHeight])).toEqual(
      [room.width, room.height].map(Math.round),
    )
    // on screen: above every other view, in the room the tab leaves for it, and gone with the tab
    const top = () =>
      launched.app.evaluate(({ BrowserWindow }) => {
        const views = BrowserWindow.getAllWindows().flatMap(({ contentView }) =>
          contentView.children.slice(-1),
        ) as Electron.WebContentsView[]
        const view = views.find(({ webContents }) => webContents?.getURL().startsWith('https://'))
        return view && { ...view.getBounds(), visible: view.getVisible() }
      })
    const strip = await home.evaluate(() => innerHeight)
    const tabHeight = await tab.evaluate(() => innerHeight)
    expect(await top()).toEqual({
      x: Math.round(room.x),
      y: Math.round(strip - tabHeight + room.y),
      width: Math.round(room.width),
      height: Math.round(room.height),
      visible: true,
    })
    await home.locator('.tab-item').first().click()
    await expect.poll(async () => (await top())?.visible).toBe(false)
    await home.locator('.tab-item', { hasText: 'Plan' }).click()
    await expect.poll(async () => (await top())?.visible).toBe(true)
    // Notion's page has nothing of this app in it
    expect(await site.evaluate(() => 'notionApi' in window || 'aiOffice' in window)).toBe(false)
    expect(await site.evaluate(() => navigator.userAgent)).not.toContain('Electron')

    for (const [button, pop] of [
      ['.ai-model-chip', '.ai-model-pop'],
      ['.ai-plus-btn', '.ai-plus-pop'],
    ]) {
      await tab.locator(button!).click()
      const menu = (await tab.locator(pop!).boundingBox())!
      expect(menu.x).toBeGreaterThanOrEqual(room.x + room.width)
      expect(menu.x + menu.width).toBeLessThanOrEqual(await tab.evaluate(() => innerWidth))
      await tab.keyboard.press('Escape')
    }

    // the conversation from Home is in the list behind the title
    await tab.locator('.ntn-threads-open').click()
    await expect(tab.locator('.ntn-thread')).toHaveText(/Add milk/)
    await tab.keyboard.press('Escape')
    await expect(tab.locator('.ntn-threads-menu')).toHaveCount(0)

    await ask(tab, 'Add milk here')
    await tab.locator('.ntn-card').getByRole('button', { name: 'Allow' }).waitFor()
    await tab.screenshot({ path: screenshotPath('notion-tab') })
    await tab.locator('.ntn-card').getByRole('button', { name: 'Allow' }).click()
    await expect(tab.locator('.kb-ask-assistant').last()).toContainText('Finished.')
    expect(edits()).toBe(1)
    const sent = await launched.app.evaluate(
      () => (globalThis as unknown as { __sent: string[] }).__sent,
    )
    expect(sent.at(-1)).toContain(PAGE_ID)
    expect(sent.join()).not.toContain(fake.state.access)

    // one click takes the edit back; an edit made since is asked about first
    const now = () => fake.state.pages.at(-1)!.text
    expect(now()).toBe('Buy tea. Buy milk.')
    await tab.locator('.ntn-undo button').click()
    await expect(tab.locator('.ntn-undo')).toHaveText('Changes undone.')
    expect(now()).toBe('Buy tea.')
    // Notion tells the time in whole seconds: let the page stand for longer than that
    fake.state.pages = [{ at: 0, text: 'Buy tea.' }]
    await ask(tab, 'Once more')
    await tab.locator('.ntn-card').getByRole('button', { name: 'Allow' }).click()
    const undo = tab.locator('.ntn-undo').last()
    await undo.getByRole('button', { name: 'Undo these AI changes' }).waitFor()
    await expect.poll(() => fake.state.calls.at(-1)!.name).toBe('notion-fetch')
    fake.state.write('Buy tea. Buy milk. My own line.')
    await undo.getByRole('button').click()
    await expect(undo).toContainText('may have been edited')
    await expect(undo.locator('strong')).toContainText('also removes those edits')
    // what is written here goes into the page: "save as" is for Home
    await expect(tab.locator('.kb-ask-action')).toHaveCount(0)
    expect(now()).toContain('My own line.')
    await tab.screenshot({ path: screenshotPath('notion-undo') })
    await undo.getByRole('button', { name: 'Undo anyway' }).click()
    await expect(undo).toHaveText('Changes undone.')
    expect(now()).toBe('Buy tea.')

    // deleting asks first, and takes only the one conversation
    await tab.locator('.ntn-threads-open').click()
    await expect(tab.locator('.ntn-thread')).toHaveCount(2)
    const here = tab.locator('.ntn-thread', { hasText: 'Add milk here' })
    tab.once('dialog', (dialog) => void dialog.dismiss())
    await here.locator('.ntn-thread-remove').click()
    await expect(tab.locator('.ntn-thread')).toHaveCount(2)
    tab.once('dialog', (dialog) => void dialog.accept())
    await here.locator('.ntn-thread-remove').click()
    await expect(tab.locator('.ntn-thread')).toHaveText(['Add milk'])
    await expect(tab.locator('.kb-ask-assistant')).toHaveCount(0)
    await tab.keyboard.press('Escape')

    await tab.locator('.ntn-ai').click()
    await expect.poll(() => site.evaluate(() => innerWidth)).toBeGreaterThan(room.width + 200)

    // without a keyring (Linux CI) the sign-in is kept in memory only
    if (process.platform !== 'linux') {
      await launched.app.close()
      launched = await launch(fake.url, userDataDir)
      await launched.page.locator('.account-btn').waitFor()
      await openSettings(launched)
      await expect(launched.page.locator('.ntn-connected')).toContainText('ada@example.com')
      await launched.page.keyboard.press('Escape')
      await launched.page.locator('.nav-item', { hasText: 'Notion' }).click()
      await waitForPageWithUrl(launched.app, `Plan-${PAGE_ID}`)
    }
  } finally {
    await launched.app.close()
    await fake.stop()
    await rm(userDataDir, { recursive: true, force: true })
  }
})

/**
 * Retakes the manual's figures that show the hosted AI, the sign-in or the star
 * button: node fork/help-shots.cjs "<path to X Office.app>"
 *
 * It runs the packaged app with a scratch home, so no figure can pick up the
 * developer's files or keys. The results go next to the official figures, in
 * topics/fork-img, where the manual looks first.
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { _electron } = require('playwright-core')

const REPO = path.resolve(__dirname, '..')
const OUT = path.join(REPO, 'apps/shell/src/renderer/src/i18n/help/topics/fork-img')
const SAVE_DIR = '/tmp/X Office'
const EXE = path.join(process.argv[2], 'Contents/MacOS/X Office')
const CLI = path.join(process.argv[2], 'Contents/Resources/cli/genoffice')
const LANGS = process.argv.length > 3 ? process.argv.slice(3) : ['zh', 'en']
/** Position in the settings sidebar, which reads: models, media, general, voice, integrations, skills, about. */
const PANES = { 'settings-general': 2, 'settings-integrations': 4, install: 6 }

async function frame(page, width = 1360, height = 850) {
  await page.setViewportSize({ width, height })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: false,
  })
  await page.waitForTimeout(600)
  return cdp
}

async function shoot(cdp, name, lang, clip) {
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    ...(clip ? { clip: { ...clip, scale: 1 } } : {}),
  })
  fs.writeFileSync(path.join(OUT, `${name}.${lang}.png`), Buffer.from(data, 'base64'))
  console.log(`wrote ${name}.${lang}.png`)
}

/** The command line's own output; it is English in every UI language. */
async function shootCli(app, name, args, env) {
  const output = execFileSync(CLI, args, { env, encoding: 'utf8' }).trim()
  const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const html = `<meta charset="utf-8"><style>
    body { margin: 0; padding: 32px; background: #1e1e1e; color: #e4e4e4 }
    pre { margin: 0; font: 12px/1.5 ui-monospace, Menlo, monospace; white-space: pre-wrap }
    b { font-weight: 400; color: #4a9eff }
  </style><pre><b>$ genoffice ${args.join(' ')}</b>\n\n${escape(output)}</pre>`
  const opened = app.waitForEvent('window')
  await app.evaluate(
    ({ BrowserWindow }, url) => {
      void new BrowserWindow({ width: 1360, height: 850 }).loadURL(url)
    },
    `data:text/html;base64,${Buffer.from(html).toString('base64')}`,
  )
  const page = await opened
  await page.locator('pre').waitFor()
  const height = await page.evaluate('document.body.scrollHeight')
  await shoot(await frame(page, 1360, height), name, 'en')
  await page.close()
}

async function run(lang) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'xoffice-help-'))
  const userData = path.join(root, 'Library/Application Support/X Office')
  const samples = path.join(root, 'help-samples')
  for (const dir of [userData, samples, SAVE_DIR, path.join(root, 'Documents')])
    fs.mkdirSync(dir, { recursive: true })
  const env = { ...process.env, HOME: root, CFFIXED_USER_HOME: root }
  const md = path.join(root, 'sample.md')
  const text =
    lang === 'zh'
      ? '# 示例文档\n\n第一段：用来展示样式的文字。\n\n第二段：更多内容。\n'
      : '# Sample document\n\nA first paragraph that shows the styles.\n\nA second paragraph with more text.\n'
  fs.writeFileSync(md, text)
  for (const ext of ['docx', 'pdf'])
    execFileSync(CLI, ['convert', md, '--to', ext, '--out', path.join(samples, `sample.${ext}`)], {
      env,
    })
  fs.writeFileSync(path.join(root, 'ops.json'), '[]')
  execFileSync(
    CLI,
    [
      ...['create', '--type', 'pptx', '--ops', path.join(root, 'ops.json')],
      ...['--out', path.join(samples, 'deck.pptx')],
    ],
    { env },
  )
  fs.writeFileSync(path.join(samples, 'notes.md'), text)
  const day = new Date('2024-03-14T10:24:00')
  for (const file of fs.readdirSync(samples)) fs.utimesSync(path.join(samples, file), day, day)
  fs.writeFileSync(
    path.join(userData, 'app-settings.json'),
    JSON.stringify({
      onboardingSeen: true,
      folderRoots: [samples],
      defaultSaveDir: SAVE_DIR,
      language: lang,
    }),
  )
  const app = await _electron.launch({
    executablePath: EXE,
    args: ['--use-mock-keychain', `--lang=${lang === 'zh' ? 'zh-CN' : lang}`],
    env: {
      ...env,
      GENOFFICE_AUTH_DIR: path.join(root, 'auth'),
      GENOFFICE_NO_SPARE_VIEW: '1',
      GENOFFICE_LANG: lang,
    },
  })
  const child = app.process()
  try {
    const home = await app.firstWindow()
    home.setDefaultTimeout(12000)
    await home.waitForTimeout(3000)
    const cdp = await frame(home)
    await home.locator('.tree-item', { hasText: 'help-samples' }).locator('.tree-name').click()
    const rows = home.locator('.recent-row')
    await rows.first().waitFor({ timeout: 15000 })
    await home.waitForTimeout(500)
    await shoot(cdp, 'home-screen', lang)
    await rows.filter({ hasText: 'sample.docx' }).locator('.recent-actions .more-btn').click()
    await home.waitForTimeout(700)
    await shoot(cdp, 'file-ops', lang)
    await home.keyboard.press('Escape')

    await home.locator('.account-btn').click()
    for (const [name, index] of Object.entries(PANES)) {
      await home.locator('.set-nav-item').nth(index).click()
      await home.waitForTimeout(600)
      await shoot(cdp, name, lang)
    }
    await home.keyboard.press('Escape')
    if (lang === 'en') {
      await shootCli(app, 'cli', ['--help'], env)
      await shootCli(app, 'mcp', ['mcp', '--help'], env)
    }

    const open = async (file) => {
      const opened = app.waitForEvent('window')
      await app.evaluate(
        ({ app: main }, target) => main.emit('open-file', { preventDefault() {} }, target),
        path.join(samples, file),
      )
      const page = await opened
      await page.locator('[data-ribbon-body]').first().waitFor({ timeout: 45000 })
      return page
    }
    const docs = await open('sample.docx')
    const docsCdp = await frame(docs)
    await docs.waitForTimeout(2500)
    await shoot(docsCdp, 'ai-panel', lang)

    const notes = await open('notes.md')
    const notesCdp = await frame(notes)
    await notes.waitForTimeout(1500)
    const band = await notes.locator('[data-ribbon-body]').first().boundingBox()
    await shoot(notesCdp, 'md-toolbar', lang, {
      x: 0,
      y: 0,
      width: 1360,
      height: band.y + band.height,
    })

    const pdf = await open('sample.pdf')
    const pdfCdp = await frame(pdf)
    await pdf.waitForTimeout(1500)
    await pdf.locator('.ribbon-tab').nth(1).click()
    await pdf
      .locator('.rb-big', { hasText: /^(标记密文|涂黑区域|涂黑|密文|Redact.*)$/ })
      .first()
      .click()
    // over the second paragraph
    await pdf.mouse.move(606, 368)
    await pdf.mouse.down()
    await pdf.mouse.move(860, 398, { steps: 6 })
    await pdf.mouse.up()
    await pdf.waitForTimeout(500)
    await shoot(pdfCdp, 'pdf-redact', lang)

    const deck = await open('deck.pptx')
    const deckCdp = await frame(deck, 1680)
    await deck.waitForTimeout(1500)
    await shoot(
      deckCdp,
      'fonts',
      lang,
      await deck.locator('[data-ribbon-body]').first().boundingBox(),
    )
  } finally {
    await Promise.race([app.close(), new Promise((r) => setTimeout(r, 5000))])
    child.kill()
    fs.rmSync(root, { recursive: true, force: true })
  }
}

fs.mkdirSync(OUT, { recursive: true })
LANGS.reduce((done, lang) => done.then(() => run(lang)), Promise.resolve()).catch((error) => {
  console.error(error)
  process.exitCode = 1
})

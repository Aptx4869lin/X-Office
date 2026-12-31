/**
 * Opens a packaged X Office.app and one file in every editor:
 *   node fork/mac-smoke.cjs "<path to X Office.app>" [folder for the pictures]
 *
 * Fails when the app does not start, has the wrong version, shows an empty
 * editor or throws in a page. It runs with a scratch home and never touches the
 * user's own profile.
 */
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { _electron } = require('playwright-core')
const { version } = require('./brand/version.json')

const APP = path.resolve(process.argv[2])
const CLI = path.join(APP, 'Contents/Resources/cli/genoffice')
const PICTURES = process.argv[3] && path.resolve(process.argv[3])
/** File to open, and what its editor has on screen once the file is loaded. */
const EDITORS = {
  'sample.docx': '[data-ribbon-body]',
  'sample.xlsx': '[data-ribbon-body]',
  'sample.pptx': '[data-ribbon-body]',
  'sample.pdf': '[data-ribbon-body]',
  'sample.md': '[data-ribbon-body]',
  'sample.html': '[data-ribbon-body]',
  'sample.board': 'canvas, svg',
}

function makeFiles(dir, env) {
  const file = (name) => path.join(dir, name)
  const cli = (...args) => execFileSync(CLI, args, { env, stdio: ['ignore', 'ignore', 'inherit'] })
  fs.writeFileSync(file('sample.md'), '# Sample\n\nSome text.\n')
  fs.writeFileSync(file('sample.html'), '<!doctype html><h1>Sample</h1><p>Some text.</p>')
  fs.writeFileSync(file('rows.json'), '[["Item","Price"],["Tea",3],["Total","=SUM(B2:B2)"]]')
  fs.writeFileSync(file('ops.json'), '[]')
  for (const ext of ['docx', 'pdf'])
    cli('convert', file('sample.md'), '--to', ext, '--out', file(`sample.${ext}`))
  cli('create', '--type', 'xlsx', '--from', file('rows.json'), '--out', file('sample.xlsx'))
  cli('create', '--type', 'pptx', '--ops', file('ops.json'), '--out', file('sample.pptx'))
  cli('create', '--type', 'whiteboard', '--out', file('sample.board'))
}

async function main() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'xoffice-smoke-'))
  const profile = path.join(root, 'Library/Application Support/X Office')
  const files = path.join(root, 'Documents')
  for (const dir of [profile, files, ...(PICTURES ? [PICTURES] : [])])
    fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(profile, 'app-settings.json'), '{"onboardingSeen":true}')
  const env = {
    ...process.env,
    HOME: root,
    CFFIXED_USER_HOME: root,
    GENOFFICE_AUTH_DIR: path.join(root, 'auth'),
  }
  makeFiles(files, env)

  const problems = []
  const app = await _electron.launch({
    executablePath: path.join(APP, 'Contents/MacOS/X Office'),
    args: ['--use-mock-keychain', '--lang=en'],
    env,
    timeout: 90_000,
  })
  const child = app.process()
  const watch = (page, name) =>
    page.on('pageerror', (error) => problems.push(`${name}: ${error.message}`))
  const picture = async (page, name) => {
    if (PICTURES) await page.screenshot({ path: path.join(PICTURES, `${name}.png`) })
  }
  try {
    const home = await app.firstWindow()
    watch(home, 'home')
    await home.locator('.account-btn').waitFor({ timeout: 60_000 })
    await picture(home, 'home')
    const shown = await app.evaluate(({ app: main }) => main.getVersion())
    if (shown !== version) problems.push(`version is ${shown}, expected ${version}`)
    console.log(`started, version ${shown}`)

    for (const [name, loaded] of Object.entries(EDITORS)) {
      try {
        const opened = app.waitForEvent('window', { timeout: 60_000 })
        await app.evaluate(
          ({ app: main }, target) => main.emit('open-file', { preventDefault() {} }, target),
          path.join(files, name),
        )
        const page = await opened
        watch(page, name)
        await page.locator(loaded).first().waitFor({ timeout: 60_000 })
        await page.waitForTimeout(2000)
        await picture(page, name)
        console.log(`opened ${name}`)
      } catch (error) {
        problems.push(`${name}: ${error.message.split('\n')[0]}`)
      }
    }
  } finally {
    await Promise.race([app.close(), new Promise((done) => setTimeout(done, 5000))])
    child.kill('SIGKILL')
    fs.rmSync(root, { recursive: true, force: true, maxRetries: 5 })
  }
  if (problems.length) throw new Error(`\n${problems.join('\n')}`)
  console.log('all editors open')
}

main().then(
  () => process.exit(0),
  (error) => {
    console.error(error)
    process.exit(1)
  },
)

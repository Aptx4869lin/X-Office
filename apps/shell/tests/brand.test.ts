import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { rebrandCopiedFiles, rebrandLinuxScript } from '../../../fork/brand/brand.cjs'
import { PRODUCT_NAME, rebrand } from '../../../fork/brand/rebrand.cjs'
import { defineConfig } from '../../../fork/brand/vite'

const root = resolve(import.meta.dirname, '../../..')

const fontFamilies = ['fonts.css', 'fonts.generated.css'].flatMap((file) =>
  [
    ...readFileSync(join(root, 'apps/docs/src/renderer/fonts', file), 'utf8').matchAll(
      /font-family: '(GenOffice [^']+)'/g,
    ),
  ].map((m) => m[1]!),
)

function sources(): string[] {
  const files: string[] = []
  for (const group of ['apps', 'packages']) {
    for (const name of readdirSync(join(root, group))) {
      let entries
      try {
        entries = readdirSync(join(root, group, name, 'src'), {
          recursive: true,
          withFileTypes: true,
        })
      } catch {
        continue
      }
      for (const entry of entries) {
        if (
          entry.isFile() &&
          /\.(?:tsx?|md|json|html)$/.test(entry.name) &&
          entry.name !== 'README.md'
        ) {
          files.push(join(entry.parentPath, entry.name))
        }
      }
    }
  }
  return files
}

describe('product name', () => {
  it('renames text, titles, folders and the user agent', () => {
    expect(rebrand("about: '关于 GenOffice',")).toBe("about: '关于 X Office',")
    expect(rebrand('<title>GenOffice Docs</title>')).toBe('<title>X Office Docs</title>')
    expect(rebrand("GenOffice's window, GenOffice은")).toBe("X Office's window, X Office은")
    expect(rebrand("'/Applications/GenOffice.app/Contents/MacOS/GenOffice'")).toBe(
      "'/Applications/X Office.app/Contents/MacOS/X Office'",
    )
    expect(rebrand('`GenOffice/${app.getVersion()}`')).toBe('`XOffice/${app.getVersion()}`')
  })

  it('leaves identifiers, saved-file markers and marked lines alone', () => {
    for (const text of [
      "import x from '@genoffice/ui'",
      'https://github.com/genspark-ai/genoffice',
      'GenOfficeCoverPage',
      "'GenOffice visual signature field: '",
      "const LEGACY = 'GenOffice' // brand:keep",
    ]) {
      expect(rebrand(text)).toBe(text)
    }
  })

  it('keeps every bundled font family, so documents still find their fonts', () => {
    expect(fontFamilies.length).toBeGreaterThan(20)
    expect(fontFamilies.filter((family) => rebrand(family) !== family)).toEqual([])
  })

  it('leaves nothing but fonts and markers under the old name in the app sources', () => {
    const kept = new RegExp(
      `GenOffice \\[A-Za-z|GenOffice visual signature|${fontFamilies.join('|')}`,
      'g',
    )
    const left: string[] = []
    for (const file of sources()) {
      for (const line of rebrand(readFileSync(file, 'utf8')).split('\n')) {
        if (line.includes('brand:keep')) continue
        if (/(?<![\w$])GenOffice(?![\w$])/.test(line.replace(kept, ''))) left.push(line)
      }
    }
    expect(left).toEqual([])
  })
})

describe('packaging', () => {
  it('names the app, its id and its permission prompts', () => {
    const config = createRequire(import.meta.url)('../electron-builder.cjs')
    expect(config.productName).toBe(PRODUCT_NAME)
    expect(config.appId).toBe('app.xoffice.desktop')
    expect(config.mac.extendInfo.NSMicrophoneUsageDescription).toMatch(/^X Office /)
    expect(createRequire(import.meta.url)('../package.json').productName).toBe(PRODUCT_NAME)
  })

  it('owns its packages: no official company, package name or missing license', () => {
    const config = createRequire(import.meta.url)('../electron-builder.cjs')
    for (const part of [config.linux, config.deb, config.rpm, config.appImage, config.nsis])
      expect(JSON.stringify(part)).not.toMatch(/mainfunc|genspark/i)
    for (const target of [config.deb, config.rpm]) {
      expect(target.packageName).toBe('x-office')
      expect(target.artifactName).toMatch(/^X-Office-/)
      expect(target.fpm).toContain('--conflicts=genoffice')
    }
    expect(config.extraMetadata.author.name).toBe(PRODUCT_NAME)
    const copied = config.extraResources.map((entry: { to: string }) => entry.to)
    expect(copied).toEqual(expect.arrayContaining(['licenses/LICENSE', 'licenses/NOTICE']))
  })

  it.skipIf(process.platform === 'win32')('points the Linux scripts at our folder', () => {
    for (const name of ['linux-after-install.sh', 'linux-after-remove.sh']) {
      const script = rebrandLinuxScript(readFileSync(join(root, 'apps/shell/build', name), 'utf8'))
      expect(script).not.toContain('GenOffice')
      expect(script).toContain('"/opt/X Office"/*)')
      execFileSync('sh', ['-n'], { input: script })
    }
  })

  it('renames the copied command-line files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'brand-'))
    try {
      mkdirSync(join(dir, 'cli'))
      const launcher = readFileSync(join(root, 'packages/cli/bin/genoffice'), 'utf8')
      writeFileSync(join(dir, 'cli/genoffice'), launcher)
      rebrandCopiedFiles(dir)
      const renamed = readFileSync(join(dir, 'cli/genoffice'), 'utf8')
      expect(renamed).toContain('app="$here/../../MacOS/X Office"')
      expect(renamed).toContain('$here/genoffice.cjs')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('runs in the main, preload and renderer builds', () => {
    const config = defineConfig({ main: {}, preload: { plugins: [] }, renderer: {} })
    for (const part of [config.main, config.preload, config.renderer]) {
      expect(part?.plugins).toEqual([expect.objectContaining({ name: 'fork-brand' })])
    }
  })
})

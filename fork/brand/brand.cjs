/** Our name in the packaged app: the electron-builder side of rebrand.cjs. */
const { existsSync, readFileSync, readdirSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { PRODUCT_NAME, rebrand } = require('./rebrand.cjs')
const { version } = require('./version.json')

const APP_ID = 'app.xoffice.desktop'
const HOMEPAGE = 'https://github.com/Aptx4869lin/X-Office'
const OWNER = 'Aptx4869lin <Aptx4869lin@users.noreply.github.com>'
const ROOT = join(__dirname, '../..')

/**
 * Who made the package, and what its files are called. The official config names
 * its own company and packages; ours must not pass for them or upgrade them.
 */
function nameInstallers(config) {
  const file = (system) => `X-Office-\${version}-${system}-\${arch}.\${ext}`
  config.mac.artifactName = file('mac')
  config.nsis.artifactName = file('windows')
  config.appImage.artifactName = file('linux')
  Object.assign(config.linux, { maintainer: OWNER, vendor: OWNER })
  for (const key of Object.keys(config.appImage.desktop.entry))
    config.appImage.desktop.entry[key] = HOMEPAGE
  for (const target of [config.deb, config.rpm]) {
    target.artifactName = file('linux')
    target.packageName = 'x-office'
    // both install /usr/bin/genoffice and genoffice.desktop
    target.fpm = [...(target.fpm || []), '--conflicts=genoffice']
  }
  // the licenses ask for a copy with every package
  for (const name of readdirSync(ROOT).filter((name) => /^(LICENSE|NOTICE)/.test(name)))
    config.extraResources.push({ from: `../../${name}`, to: `licenses/${name}` })
}

/**
 * The deb/rpm scripts hold the install folder, which has a space in our name.
 * electron-builder reads them before any hook runs, so the packaging workflow
 * rewrites them in its checkout: node fork/brand/brand.cjs linux-scripts
 */
function rebrandLinuxScript(text) {
  return rebrand(text.replaceAll('/opt/GenOffice/*)', `"/opt/${PRODUCT_NAME}"/*)`)).replaceAll(
    'ln -s $launcher $link',
    "ln -s '$launcher' $link",
  )
}

function rebrandValues(value) {
  for (const key of Object.keys(value)) {
    if (typeof value[key] === 'string') value[key] = rebrand(value[key])
    else if (value[key] && typeof value[key] === 'object') rebrandValues(value[key])
  }
}

/** Files electron-builder copies as they are, below the packaged resources. */
const COPIED_FILES = [
  'cli/genoffice',
  'cli/genoffice.cmd',
  'cli/genoffice.cjs',
  'cli/skills/genoffice/SKILL.md',
]

function rebrandCopiedFiles(resourcesDir) {
  for (const rel of COPIED_FILES) {
    const file = join(resourcesDir, rel)
    if (existsSync(file)) writeFileSync(file, rebrand(readFileSync(file, 'utf8')))
  }
}

/** electron-builder config: name, version, app id, permission texts and the copied files. */
function brandBuilderConfig(config) {
  rebrandValues(config)
  config.appId = APP_ID
  nameInstallers(config)
  config.extraMetadata = {
    version,
    homepage: HOMEPAGE,
    author: { name: PRODUCT_NAME },
    description: 'Office suite you edit by talking, with your own AI',
    ...config.extraMetadata,
  }
  const { afterPack } = config
  config.afterPack = async (context) => {
    if (afterPack) await afterPack(context)
    const mac = context.electronPlatformName === 'darwin'
    rebrandCopiedFiles(
      mac
        ? join(context.appOutDir, `${PRODUCT_NAME}.app`, 'Contents', 'Resources')
        : join(context.appOutDir, 'resources'),
    )
  }
  return config
}

module.exports = { APP_ID, rebrandCopiedFiles, rebrandLinuxScript, brandBuilderConfig }

if (require.main === module && process.argv[2] === 'linux-scripts') {
  for (const name of ['linux-after-install.sh', 'linux-after-remove.sh']) {
    const file = join(ROOT, 'apps/shell/build', name)
    writeFileSync(file, rebrandLinuxScript(readFileSync(file, 'utf8')))
  }
}

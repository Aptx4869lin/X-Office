/** Our name in the packaged app: the electron-builder side of rebrand.cjs. */
const { existsSync, readFileSync, writeFileSync } = require('node:fs')
const { join } = require('node:path')
const { PRODUCT_NAME, rebrand } = require('./rebrand.cjs')
const { version } = require('./version.json')

const APP_ID = 'app.xoffice.desktop'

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
  config.extraMetadata = { version, ...config.extraMetadata }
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

module.exports = { APP_ID, rebrandCopiedFiles, brandBuilderConfig }

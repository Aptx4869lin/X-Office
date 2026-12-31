/**
 * Writes the X Office icon over every icon file of the app, from
 * fork/brand/icon/x-office.png. Run it again when an official update brought
 * its own icon back (macOS only, for iconutil):
 *   node fork/brand/icon/make-icons.mjs
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCanvas, loadImage } from '@napi-rs/canvas'

const root = join(import.meta.dirname, '../../..')
const at = (path) => join(root, path)
const source = await loadImage(join(import.meta.dirname, 'x-office.png'))

/** the plate is meant to be solid; the drawing leaves it a few percent see-through */
function solid(image) {
  const canvas = createCanvas(image.width, image.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  const data = ctx.getImageData(0, 0, image.width, image.height)
  for (let i = 3; i < data.data.length; i += 4) if (data.data[i] >= 235) data.data[i] = 255
  ctx.putImageData(data, 0, 0)
  return canvas
}
const art = solid(source)

/** halved step by step, so small sizes stay smooth */
function render(size, ratio = 1) {
  const content = Math.round(size * ratio)
  let current = art
  while (current.width / 2 > content) {
    const half = createCanvas(Math.round(current.width / 2), Math.round(current.height / 2))
    const ctx = half.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(current, 0, 0, half.width, half.height)
    current = half
  }
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const margin = (size - content) / 2
  ctx.drawImage(current, margin, margin, content, content)
  return canvas.toBuffer('image/png')
}

/** ICO container with PNG entries */
function ico(sizes) {
  const pngs = sizes.map((size) => render(size))
  const head = Buffer.alloc(6 + 16 * sizes.length)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(sizes.length, 4)
  let offset = head.length
  sizes.forEach((size, i) => {
    const o = 6 + i * 16
    head.writeUInt8(size % 256, o)
    head.writeUInt8(size % 256, o + 1)
    head.writeUInt16LE(1, o + 4)
    head.writeUInt16LE(32, o + 6)
    head.writeUInt32LE(pngs[i].length, o + 8)
    head.writeUInt32LE(offset, o + 12)
    offset += pngs[i].length
  })
  return Buffer.concat([head, ...pngs])
}

// macOS icons keep the standard margin: 824 of 1024 is drawn on
const MAC = 824 / 1024
const tmp = mkdtempSync(join(tmpdir(), 'x-office-icon-'))
try {
  const iconset = join(tmp, 'icon.iconset')
  mkdirSync(iconset)
  for (const size of [16, 32, 128, 256, 512]) {
    writeFileSync(join(iconset, `icon_${size}x${size}.png`), render(size, MAC))
    writeFileSync(join(iconset, `icon_${size}x${size}@2x.png`), render(size * 2, MAC))
  }
  for (const app of ['docs', 'shell']) {
    const build = at(`apps/${app}/build`)
    execFileSync('iconutil', ['-c', 'icns', iconset, '-o', join(build, 'icon.icns')])
    writeFileSync(join(build, 'icon.ico'), ico([16, 24, 32, 48, 64, 128, 256]))
    writeFileSync(join(build, 'icon.png'), render(1024))
    writeFileSync(join(build, 'icon-mac.png'), render(1024, MAC))
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
for (const size of [16, 32, 48, 64, 128, 256, 512, 1024]) {
  writeFileSync(at(`apps/shell/build/icons/${size}x${size}.png`), render(size))
}
for (const assets of [
  'shell/src/renderer/src/assets',
  'docs/src/renderer/assets',
  'sheets/src/renderer/assets',
  'slides/src/renderer/assets',
]) {
  writeFileSync(at(`apps/${assets}/app-icon.png`), render(1024))
}
writeFileSync(at('apps/shell/src/renderer/src/assets/x-office-mark.png'), render(128))

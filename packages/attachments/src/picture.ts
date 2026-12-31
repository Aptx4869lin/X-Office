import { stat, mkdtemp, writeFile } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { nativeImage } from 'electron'
import { ATTACHMENT_IMAGE_EXTS, type AttachmentMeta } from './index'

/** past this, providers refuse a picture */
const MAX_BYTES = 5 * 1024 * 1024
const MAX_SIDE = 2048
/** pictures no model takes as they are; the system can draw most of them */
const CONVERTED = new Set(
  (
    'heic heif tif tiff bmp avif jfif jp2 jxl ico icns psd tga ' +
    'dng raf nef nrw arw cr2 cr3 orf rw2 pef srw'
  ).split(' '),
)

/**
 * The picture a model is sent for this file: the file itself, or a smaller JPEG or PNG copy of
 * one that is too large or in another format. Undefined for a file that is no picture, null for
 * a picture that cannot be sent.
 */
export async function sentPicture(
  path: string,
  size: number,
  tempFolder: () => Promise<string>,
): Promise<AttachmentMeta | null | undefined> {
  const name = basename(path)
  const ext = extname(path).slice(1).toLowerCase()
  const plain = ATTACHMENT_IMAGE_EXTS.has(ext)
  if (plain && size <= MAX_BYTES) return { path, name, ext, sizeBytes: size }
  if (!plain && !CONVERTED.has(ext)) return undefined
  try {
    const image = await drawn(path)
    if (image.isEmpty()) return null
    const png = ext === 'png' ? image.toPNG() : null
    const kept = png && png.length <= MAX_BYTES ? png : null
    const bytes = kept ?? image.toJPEG(88)
    if (bytes.length > MAX_BYTES) return null
    const copyName = `${name.slice(0, name.length - ext.length)}${kept ? 'png' : 'jpg'}`
    const copy = join(await mkdtemp(join(await tempFolder(), 'picture-')), copyName)
    await writeFile(copy, bytes)
    return {
      path: copy,
      name: copyName,
      ext: kept ? 'png' : 'jpg',
      sizeBytes: (await stat(copy)).size,
    }
  } catch {
    return null
  }
}

async function drawn(path: string): Promise<Electron.NativeImage> {
  const image = nativeImage.createFromPath(path)
  if (image.isEmpty()) {
    return nativeImage.createThumbnailFromPath(path, { width: MAX_SIDE, height: MAX_SIDE })
  }
  const { width, height } = image.getSize()
  const scale = MAX_SIDE / Math.max(width, height)
  return scale < 1 ? image.resize({ width: Math.round(width * scale), quality: 'best' }) : image
}

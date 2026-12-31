import {
  cpSync,
  existsSync,
  lstatSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'

/**
 * The app was called GenOffice before it became X Office. On the first launch
 * under the new name, settings and chats are copied from the old profile and
 * the default documents folder is renamed. The old profile stays in place.
 */
export const LEGACY_NAME = 'GenOffice' // brand:keep

export interface LegacyProfilePaths {
  legacyProfile: string
  profile: string
  legacyDocuments: string
  documents: string
}

/** Process state, sockets and caches: wrong or useless in a copied profile. */
const SKIPPED =
  /^(?:Singleton.*|control\.(?:json|sock)|open-documents\.json|file-index\.db.*|.*Cache)$/

function isEmptyOrMissing(dir: string): boolean {
  return !existsSync(dir) || readdirSync(dir).length === 0
}

function jsonFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.jsonl?$/.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
}

/** Points recent files, open tabs and chats at the renamed folder. */
function repointPaths(profile: string, from: string, to: string): void {
  const escape = (path: string): string => JSON.stringify(path).slice(1, -1)
  for (const file of jsonFiles(profile)) {
    const text = readFileSync(file, 'utf8')
    let next = text
    // the folder itself, or something inside it; not a sibling that shares the prefix
    for (const end of ['/', '\\\\', '"']) {
      next = next.replaceAll(`"${escape(from)}${end}`, () => `"${escape(to)}${end}`)
    }
    if (next !== text) writeFileSync(file, next)
  }
}

/** Returns whether an old profile was taken over. */
export function adoptLegacyProfile(paths: LegacyProfilePaths): boolean {
  const { legacyProfile, profile, legacyDocuments, documents } = paths
  if (!isEmptyOrMissing(profile) || isEmptyOrMissing(legacyProfile)) return false
  // copied aside first: an interrupted copy must not pass for a finished profile
  const staging = `${profile}.importing`
  try {
    rmSync(staging, { recursive: true, force: true })
    cpSync(legacyProfile, staging, {
      recursive: true,
      filter: (source) => {
        if (source === legacyProfile) return true
        const stat = lstatSync(source)
        return (stat.isFile() || stat.isDirectory()) && !SKIPPED.test(basename(source))
      },
    })
    rmSync(profile, { recursive: true, force: true })
    renameSync(staging, profile)
  } catch (err) {
    console.warn('[shell] could not take over the old profile:', err)
    rmSync(staging, { recursive: true, force: true })
    return false
  }
  try {
    if (existsSync(legacyDocuments) && !existsSync(documents)) {
      renameSync(legacyDocuments, documents)
      repointPaths(profile, legacyDocuments, documents)
    }
  } catch (err) {
    // the files stay where they were and the recent list still opens them
    console.warn('[shell] could not rename the old documents folder:', err)
  }
  return true
}

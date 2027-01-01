import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import type { SavedConnection } from './connection'

/** what the system encrypts with; the shape of the app's `createSafeStorageCipher()` */
export interface Cipher {
  isAvailable(): boolean
  encrypt(plain: string): string
  decrypt(blob: string): string
}

/** The sign-in on disk: encrypted, or not there at all. */
export function createStore(file: string, cipher: Cipher) {
  return {
    load(): SavedConnection | null {
      let blob: string
      try {
        blob = readFileSync(file, 'utf8')
      } catch {
        return null
      }
      try {
        return JSON.parse(cipher.decrypt(blob)) as SavedConnection
      } catch {
        // another account or a lost key: the user signs in again
        return null
      }
    },
    save(saved: SavedConnection | null): boolean {
      try {
        if (saved && cipher.isAvailable()) {
          const next = `${file}.new`
          writeFileSync(next, cipher.encrypt(JSON.stringify(saved)), { mode: 0o600 })
          renameSync(next, file)
          return true
        }
        rmSync(file, { force: true })
        return !saved
      } catch {
        return false
      }
    },
  }
}

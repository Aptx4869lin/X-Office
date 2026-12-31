import { mkdtempSync, existsSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setBuiltInAiForTests } from '@genoffice/ai-provider'
import { genofficeLogout, loadGenofficeAuth, startGenofficeLogin } from '../src/genoffice-auth'
import { gskApiKey, hasGskAuth } from '../src/gsk'

describe('with the hosted AI removed', () => {
  const fetchMock = vi.fn()
  let dir: string
  beforeEach(() => {
    setBuiltInAiForTests(false)
    dir = mkdtempSync(join(tmpdir(), 'builtin-ai-off-'))
    vi.stubGlobal('fetch', fetchMock)
    vi.stubEnv('GSK_API_KEY', 'gsk-from-env')
    vi.stubEnv('GENOFFICE_AUTH_DIR', dir)
    writeFileSync(join(dir, 'auth.json'), JSON.stringify({ apiKey: 'gsk-from-file' }))
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    rmSync(dir, { recursive: true, force: true })
    setBuiltInAiForTests(true)
  })

  it('ignores a key from the environment and from an official install', () => {
    expect(gskApiKey()).toBe('')
    expect(hasGskAuth()).toBe(false)
    expect(loadGenofficeAuth()).toBeNull()
  })

  it('neither opens a login nor touches the stored sign-in', async () => {
    expect(startGenofficeLogin()).toBe(false)
    await genofficeLogout()
    expect(existsSync(join(dir, 'auth.json'))).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

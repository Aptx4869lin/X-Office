import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ProjectStore } from '@genoffice/project-store'
import { adoptLegacyProfile, type LegacyProfilePaths } from '../src/main/legacy-profile'

let root: string
let paths: LegacyProfilePaths

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'legacy-profile-')))
  paths = {
    legacyProfile: join(root, 'support', 'Old'),
    profile: join(root, 'support', 'New Name'),
    legacyDocuments: join(root, 'Documents', 'Old'),
    documents: join(root, 'Documents', 'New Name'),
  }
  mkdirSync(paths.legacyProfile, { recursive: true })
  mkdirSync(paths.legacyDocuments, { recursive: true })
})

afterEach(() => rmSync(root, { recursive: true, force: true }))

const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))

describe('adoptLegacyProfile', () => {
  it('carries over settings, documents and the chat of each document', () => {
    const doc = join(paths.legacyDocuments, '每日计划.pdf')
    const sibling = join(root, 'Documents', 'Old stuff', 'a.pdf')
    writeFileSync(doc, 'pdf')
    writeFileSync(join(paths.legacyProfile, 'ai-settings.json'), '{"provider":"openai"}')
    writeFileSync(join(paths.legacyProfile, 'recent.json'), JSON.stringify([doc, sibling]))
    symlinkSync('host-1', join(paths.legacyProfile, 'SingletonLock'))
    writeFileSync(join(paths.legacyProfile, 'control.json'), '{}')
    const before = new ProjectStore(paths.legacyProfile).resolveChatForFile(doc)
    new ProjectStore(paths.legacyProfile).appendChatMessage(before.projectId, before.chatId, {
      role: 'user',
      text: 'question',
    })
    new ProjectStore(paths.legacyProfile).appendChatMessage(before.projectId, before.chatId, {
      role: 'assistant',
      text: 'answer',
    })

    expect(adoptLegacyProfile(paths)).toBe(true)

    const moved = join(paths.documents, '每日计划.pdf')
    expect(readFileSync(moved, 'utf8')).toBe('pdf')
    expect(existsSync(paths.legacyDocuments)).toBe(false)
    expect(json(join(paths.profile, 'ai-settings.json'))).toEqual({ provider: 'openai' })
    expect(json(join(paths.profile, 'recent.json'))).toEqual([moved, sibling])
    expect(existsSync(join(paths.profile, 'SingletonLock'))).toBe(false)
    expect(existsSync(join(paths.profile, 'control.json'))).toBe(false)
    const store = new ProjectStore(paths.profile)
    const after = store.resolveChatForFile(moved)
    expect(after).toEqual(before)
    expect(store.loadChat(after.projectId, after.chatId).at(-1)?.text).toBe('answer')
    // the old profile is a fallback, not consumed
    expect(existsSync(join(paths.legacyProfile, 'ai-settings.json'))).toBe(true)
  })

  it('does nothing once the new profile is in use', () => {
    writeFileSync(join(paths.legacyProfile, 'recent.json'), '[]')
    mkdirSync(paths.profile)
    writeFileSync(join(paths.profile, 'recent.json'), '["mine"]')
    expect(adoptLegacyProfile(paths)).toBe(false)
    expect(json(join(paths.profile, 'recent.json'))).toEqual(['mine'])
    expect(existsSync(paths.legacyDocuments)).toBe(true)
  })

  it('leaves both folders alone when the new documents folder exists', () => {
    const doc = join(paths.legacyDocuments, 'a.docx')
    writeFileSync(doc, 'x')
    mkdirSync(paths.documents)
    writeFileSync(join(paths.legacyProfile, 'recent.json'), JSON.stringify([doc]))
    expect(adoptLegacyProfile(paths)).toBe(true)
    expect(json(join(paths.profile, 'recent.json'))).toEqual([doc])
    expect(existsSync(doc)).toBe(true)
  })
})

import { afterAll, beforeAll, expect, it } from 'vitest'
import { setBuiltInAiForTests } from '@genoffice/ai-provider'
import { chosenVoiceModels, voiceModelGaps } from '../src/shared/voice-models'
import { BYOK_STRINGS } from '@genoffice/i18n'

const endpoint = { baseUrl: '', apiKey: '', model: '' }
const stored = {
  asr: { provider: 'genspark', custom: endpoint },
  tts: { provider: 'genspark', custom: { ...endpoint, voice: '' } },
  fast: { provider: 'genspark', custom: endpoint },
} as unknown as Parameters<typeof chosenVoiceModels>[0]

beforeAll(() => setBuiltInAiForTests(false))
afterAll(() => setBuiltInAiForTests(true))

it('maps a stored choice of the hosted voice service to the user’s own', () => {
  expect(chosenVoiceModels(stored, true)).toEqual({ asr: 'custom', tts: 'custom', fast: 'main' })
})

it('never asks for a sign-in', () => {
  const account = { signedIn: false, mainReady: false, mainNeedsSignIn: true }
  const gaps = voiceModelGaps(stored, account as Parameters<typeof voiceModelGaps>[1])
  expect(Object.values(gaps)).not.toContain('sign-in')
  expect(gaps.fast).toBeTruthy()
})

it('has replacement texts in every language that never mention the hosted service', () => {
  for (const texts of Object.values(BYOK_STRINGS)) {
    expect(Object.values(texts).every(Boolean)).toBe(true)
    expect(JSON.stringify(texts)).not.toMatch(/genspark/i)
    expect(texts.voiceGap).toContain('{name}')
  }
})

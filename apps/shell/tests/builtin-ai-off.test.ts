import { expect, it } from 'vitest'
import { BYOK_STRINGS } from '@genoffice/i18n'

it('has replacement texts in every language that never mention the hosted service', () => {
  for (const texts of Object.values(BYOK_STRINGS)) {
    expect(Object.values(texts).every(Boolean)).toBe(true)
    expect(JSON.stringify(texts)).not.toMatch(/genspark/i)
  }
})

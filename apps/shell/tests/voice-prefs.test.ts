import { describe, expect, it } from 'vitest'
import {
  sanitizeVoicePrefs,
  shortcutFromKey,
  shortcutLabel,
  validShortcut,
} from '../src/shared/voice-prefs'
import { VOICE_SUMMON_SHORTCUT } from '../src/shared/voice-shell-api'

const key = (
  code: string,
  held: Partial<Record<'meta' | 'ctrl' | 'alt' | 'shift', boolean>> = {},
) => ({
  code,
  metaKey: held.meta === true,
  ctrlKey: held.ctrl === true,
  altKey: held.alt === true,
  shiftKey: held.shift === true,
})

describe('voice preferences', () => {
  it('falls back to the defaults for anything it cannot read', () => {
    const usual = { shortcut: VOICE_SUMMON_SHORTCUT, apiKey: '', model: '' }
    expect(sanitizeVoicePrefs(null)).toEqual(usual)
    expect(sanitizeVoicePrefs({ shortcut: 'A', apiKey: 7, pace: 'slow', notes: 'a' })).toEqual(
      usual,
    )
    expect(sanitizeVoicePrefs({ shortcut: 'Alt+Space', apiKey: ' k ', model: 'm' })).toEqual({
      shortcut: 'Alt+Space',
      apiKey: 'k',
      model: 'm',
    })
  })

  it('takes a shortcut only when it cannot be typed by accident', () => {
    expect(validShortcut('CommandOrControl+Shift+Space')).toBe(true)
    expect(validShortcut('F8')).toBe(true)
    expect(validShortcut('Alt+V')).toBe(true)
    expect(validShortcut('V')).toBe(false)
    expect(validShortcut('Shift+V')).toBe(false)
    expect(validShortcut('Escape')).toBe(false)
    expect(validShortcut('Control+Escape')).toBe(false)
    expect(validShortcut('Control+Control+V')).toBe(false)
    expect(validShortcut('Hyper+V')).toBe(false)
  })

  it('spells the shortcut a key press makes', () => {
    expect(shortcutFromKey(key('KeyV', { meta: true, shift: true }), true)).toBe('Command+Shift+V')
    expect(shortcutFromKey(key('KeyV', { meta: true }), false)).toBe('Super+V')
    expect(shortcutFromKey(key('Digit2', { ctrl: true, alt: true }), false)).toBe('Control+Alt+2')
    expect(shortcutFromKey(key('ArrowUp', { alt: true }), true)).toBe('Alt+Up')
    expect(shortcutFromKey(key('F9'), true)).toBe('F9')
    expect(shortcutFromKey(key('MetaLeft', { meta: true }), true)).toBeNull()
    expect(shortcutFromKey(key('KeyV'), true)).toBeNull()
  })

  it('writes the shortcut the way the platform does', () => {
    expect(shortcutLabel('CommandOrControl+Shift+Space', true)).toBe('\u2318\u21e7Space')
    expect(shortcutLabel('CommandOrControl+Shift+Space', false)).toBe('Ctrl+Shift+Space')
    expect(shortcutLabel('Control+Alt+V', true)).toBe('\u2303\u2325V')
    expect(shortcutLabel('Super+V', false)).toBe('Win+V')
  })
})

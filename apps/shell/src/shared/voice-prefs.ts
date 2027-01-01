/**
 * The user's own choices for voice control: the model that listens, and the shortcut.
 *
 * Electron-free: what is read from disk or sent over IPC is passed in.
 */

import { VOICE_SUMMON_SHORTCUT, type VoicePrefs } from './voice-shell-api'

const MODIFIERS = ['CommandOrControl', 'Command', 'Control', 'Super', 'Alt', 'Shift']
const KEY = /^([A-Z0-9]|F([1-9]|1\d|2[0-4])|Space|Tab|Up|Down|Left|Right|Home|End|PageUp|PageDown)$/

/** An accelerator that cannot be typed by accident: a function key, or a key with Cmd, Ctrl or Alt held. */
export function validShortcut(accelerator: string): boolean {
  const parts = accelerator.split('+')
  const key = parts.pop() ?? ''
  if (!KEY.test(key) || new Set(parts).size !== parts.length) return false
  if (!parts.every((part) => MODIFIERS.includes(part))) return false
  return /^F\d/.test(key) || parts.some((part) => part !== 'Shift')
}

const words = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

export function sanitizeVoicePrefs(raw: unknown): VoicePrefs {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const shortcut = typeof value.shortcut === 'string' ? value.shortcut : ''
  return {
    shortcut: validShortcut(shortcut) ? shortcut : VOICE_SUMMON_SHORTCUT,
    apiKey: words(value.apiKey),
    model: words(value.model),
  }
}

const MAC_SIGNS: Record<string, string> = {
  CommandOrControl: '\u2318',
  Command: '\u2318',
  Control: '\u2303',
  Alt: '\u2325',
  Shift: '\u21e7',
}

/** The accelerator as the platform writes shortcuts. */
export function shortcutLabel(accelerator: string, mac: boolean): string {
  const parts = accelerator.split('+')
  if (mac) return parts.map((part) => MAC_SIGNS[part] ?? part).join('')
  return parts
    .map((part) => (part === 'CommandOrControl' || part === 'Control' ? 'Ctrl' : part))
    .map((part) => (part === 'Super' ? 'Win' : part))
    .join('+')
}

/** The accelerator a key press spells, or null while it is not one yet (a modifier alone, a bare letter). */
export function shortcutFromKey(
  event: {
    code: string
    metaKey: boolean
    ctrlKey: boolean
    altKey: boolean
    shiftKey: boolean
  },
  mac: boolean,
): string | null {
  const code = event.code
  const key = /^Key[A-Z]$/.test(code)
    ? code.slice(3)
    : /^Digit\d$/.test(code)
      ? code.slice(5)
      : /^Arrow/.test(code)
        ? code.slice(5)
        : code
  const parts = [
    ...(event.metaKey ? [mac ? 'Command' : 'Super'] : []),
    ...(event.ctrlKey ? ['Control'] : []),
    ...(event.altKey ? ['Alt'] : []),
    ...(event.shiftKey ? ['Shift'] : []),
    key,
  ]
  const accelerator = parts.join('+')
  return validShortcut(accelerator) ? accelerator : null
}

import { expect, it } from 'vitest'
import { isHistoryItem } from '../src/main/voice/voice-quick'

it('knows the menu item by its command or its shortcut, never a system role', () => {
  expect(isHistoryItem({ id: 'docs-cmd:undo', accelerator: 'Alt+U' }, 'undo')).toBe(true)
  expect(isHistoryItem({ id: 'docs-cmd:redo' }, 'undo')).toBe(false)
  expect(isHistoryItem({ id: '12', accelerator: 'CmdOrCtrl+Z' }, 'undo')).toBe(true)
  expect(isHistoryItem({ accelerator: 'Shift+CmdOrCtrl+Z' }, 'undo')).toBe(false)
  expect(isHistoryItem({ accelerator: 'Shift+CmdOrCtrl+Z' }, 'redo')).toBe(true)
  expect(isHistoryItem({ role: 'undo', accelerator: 'CmdOrCtrl+Z' }, 'undo')).toBe(false)
})

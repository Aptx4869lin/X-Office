interface MenuEntry {
  id?: string
  role?: string
  accelerator?: unknown
}

const CHORD: Record<'undo' | 'redo', RegExp> = {
  undo: /^(?:cmdorctrl|commandorcontrol)\+z$/i,
  redo: /^(?:shift\+(?:cmdorctrl|commandorcontrol)|(?:cmdorctrl|commandorcontrol)\+shift)\+z$/i,
}

/**
 * The menu item that undoes or redoes, known by its command, since the label names the step and
 * the shortcut can be changed. A role is carried out by the system, not by a click: never one of those.
 * Documents have no item that only redoes: theirs turns into "repeat" once something is typed.
 */
export function isHistoryItem(item: MenuEntry, command: 'undo' | 'redo'): boolean {
  if (item.role) return false
  if (item.id?.includes(':')) return item.id.split(':')[1] === command
  return typeof item.accelerator === 'string' && CHORD[command].test(item.accelerator)
}

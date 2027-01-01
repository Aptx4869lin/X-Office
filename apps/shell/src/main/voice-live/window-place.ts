/** Where the voice window goes: a bar that grows upward into a panel. Electron-free. */

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export const BAR_WIDTH = 440
export const BAR_HEIGHT = 64
const PANEL_HEIGHT = 460
const MARGIN = 56

/** At first: low in the middle of the app, clear of the chat box at its side. */
export function firstPlace(app: Box, area: Box, open: boolean): Box {
  const x = Math.round(app.x + (app.width - BAR_WIDTH) / 2)
  const y = Math.min(app.y + app.height, area.y + area.height) - MARGIN - BAR_HEIGHT
  const bar = {
    x: Math.min(Math.max(x, area.x), area.x + area.width - BAR_WIDTH),
    y: Math.max(y, area.y),
    width: BAR_WIDTH,
    height: BAR_HEIGHT,
  }
  return open ? grown(bar, area) : bar
}

/** The bar stays where it is, unless the screen has no room above it. */
export function grown(bar: Box, area: Box, wanted = PANEL_HEIGHT): Box {
  const height = Math.min(wanted, PANEL_HEIGHT, area.height)
  return { ...bar, y: Math.max(area.y, bar.y + bar.height - height), height }
}

/**
 * The window at another height, and the bar it stands on: the one it grew from,
 * or the foot of the window when that was moved since.
 */
export function resized(
  now: Box,
  bar: Box | null,
  height: number,
  area: Box,
): { bar: Box; box: Box } {
  const from = bar && grown(bar, area, now.height)
  const base =
    bar && from && from.x === now.x && from.y === now.y
      ? bar
      : { ...now, y: now.y + now.height - BAR_HEIGHT, height: BAR_HEIGHT }
  return { bar: base, box: grown(base, area, height) }
}

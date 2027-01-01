export type VoiceFamily = 'docs' | 'sheets' | 'slides'

export interface VoiceTool {
  name: string
  description: string
  /** JSON schema of the arguments, without the `document` field the caller injects */
  parameters: Record<string, unknown>
  mutates: boolean
  /** what it did is only known from what the screen or the window shows next: the command never ends on it */
  look?: boolean
  /** whether two results of the same call show that nothing changed between them; without it a repeat is never judged */
  unchanged?(before: string, after: string): boolean
  /** whether a result says something the sentence written before the call could not: the reply is made after it */
  news?(result: string): boolean
  run(args: Record<string, unknown>): Promise<string>
}

/** Cell addresses to preview from a loaded range such as "A1:F40", capped at `limit`. */
export function previewAddresses(loadedRange: string, limit = 100): string[] {
  const match = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(loadedRange.trim().toUpperCase())
  if (!match) return []
  const col = (letters: string): number =>
    [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0)
  const name = (n: number): string => {
    let out = ''
    for (let v = n; v > 0; v = Math.floor((v - 1) / 26))
      out = String.fromCharCode(65 + ((v - 1) % 26)) + out
    return out
  }
  const firstCol = col(match[1]!)
  const cols = Math.min(col(match[3]!) - firstCol + 1, 10)
  const firstRow = Number(match[2])
  const rows = Math.min(Number(match[4]) - firstRow + 1, Math.floor(limit / Math.max(cols, 1)))
  const out: string[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) out.push(`${name(firstCol + c)}${firstRow + r}`)
  return out
}

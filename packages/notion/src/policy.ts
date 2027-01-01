/**
 * What the AI may do in Notion. The main process applies this to every call, so
 * nothing a page or a model says can get past the question to the user.
 */

const READS = new Set([
  'notion-search',
  'notion-fetch',
  'notion-list-pages',
  'notion-list-page-backlinks',
  'notion-query-data-sources',
  'notion-get-comments',
  'notion-get-async-task',
])
const WRITES = new Set([
  'notion-create-pages',
  'notion-update-page',
  'notion-move-pages',
  'notion-duplicate-page',
  'notion-create-database',
  'notion-update-data-source',
  'notion-create-view',
  'notion-update-view',
  'notion-create-comment',
])
const DELETES = new Set(['notion-delete-pages', 'notion-delete-databases'])

export const NOTION_TOOL_PREFIX = 'notion-'

/** `ask` may be waived for a conversation, `always` may not; `refuse` is not offered to the AI */
export type Decision = 'run' | 'ask' | 'always' | 'refuse'

export const isOffered = (tool: string): boolean =>
  READS.has(tool) || WRITES.has(tool) || DELETES.has(tool)

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** anything that is not a plain list counts as several, so it cannot slip by */
const severalOf = (value: unknown): boolean =>
  value !== undefined && (!Array.isArray(value) || value.length > 1)

/** A column or its choices can go with the values in them. */
const LOSES_DATA = /\b(DROP\s+COLUMN|ALTER\s+COLUMN)\b/i

export function decide(tool: string, args: Record<string, unknown>): Decision {
  if (READS.has(tool)) return 'run'
  if (DELETES.has(tool)) return 'always'
  if (!WRITES.has(tool)) return 'refuse'
  const many = severalOf(args.pages) || severalOf(args.page_or_database_ids)
  const deletes =
    args.command === 'replace_content' ||
    args.allow_deleting_content === true ||
    args.in_trash === true ||
    LOSES_DATA.test(typeof args.statements === 'string' ? args.statements : '')
  return many || deletes ? 'always' : 'ask'
}

/**
 * The user's answer stands in for Notion's own flag, never the model's word. Nor is a
 * change left to run on in the background: what the page then reads as could not be told.
 */
export function withoutClaims(args: Record<string, unknown>): Record<string, unknown> {
  const { user_confirmed: _claimed, allow_async: _later, ...rest } = args
  return rest
}

export const confirmedArgs = (
  tool: string,
  args: Record<string, unknown>,
): Record<string, unknown> => (DELETES.has(tool) ? { ...args, user_confirmed: true } : args)

export type ChangeAction =
  | 'create'
  | 'edit'
  | 'replace'
  | 'delete'
  | 'move'
  | 'duplicate'
  | 'newDatabase'
  | 'database'
  | 'comment'

export interface ChangeLine {
  sign: '+' | '-' | ' '
  text: string
}

/** What the card shows: exactly what will be sent, in a form a person can read. */
export interface ChangeView {
  action: ChangeAction
  /** titles, or ids where no title is known */
  targets: string[]
  lines: ChangeLine[]
}

const ACTIONS: Record<string, ChangeAction> = {
  'notion-create-pages': 'create',
  'notion-update-page': 'edit',
  'notion-move-pages': 'move',
  'notion-duplicate-page': 'duplicate',
  'notion-create-comment': 'comment',
  'notion-delete-pages': 'delete',
  'notion-delete-databases': 'delete',
}

const text = (value: unknown): string =>
  typeof value === 'string' ? value : JSON.stringify(value, null, 2)

const block = (sign: ChangeLine['sign'], value: unknown): ChangeLine[] =>
  value === undefined || value === ''
    ? []
    : text(value)
        .split('\n')
        .map((line) => ({ sign, text: line }))

/** ids of what a call changes; the caller looks their titles up */
export function targetIds(args: Record<string, unknown>): string[] {
  return [
    args.page_id,
    args.data_source_id,
    args.view_id,
    ...list(args.page_ids),
    ...list(args.database_ids),
    ...list(args.page_or_database_ids),
  ].filter((id): id is string => typeof id === 'string')
}

const pageTitle = (page: Record<string, unknown>): string => {
  const properties = (page.properties ?? {}) as Record<string, unknown>
  const title = properties.title ?? Object.values(properties).find((v) => typeof v === 'string')
  return typeof title === 'string' ? title : ''
}

/** The columns a `CREATE TABLE (...)` names, one a line; null when it reads otherwise. */
function columnsOf(schema: unknown): string[] | null {
  const body =
    typeof schema === 'string' && /^\s*CREATE\s+TABLE\s*\(([\s\S]*)\)\s*;?\s*$/i.exec(schema)
  if (!body) return null
  const columns = ['']
  let depth = 0
  let quote = ''
  for (const char of body[1]!) {
    if (quote) quote = char === quote ? '' : quote
    else if (char === '"' || char === "'") quote = char
    else if (char === '(') depth += 1
    else if (char === ')') depth -= 1
    if (char === ',' && !quote && depth === 0) columns.push('')
    else columns[columns.length - 1] += char
  }
  return columns.map((column) => column.trim().replace(/^"([^"]*)"\s+/, '$1: ')).filter(Boolean)
}

export function describeChange(
  tool: string,
  args: Record<string, unknown>,
  titleOf: (id: string) => string = (id) => id,
): ChangeView {
  const targets = targetIds(args).map(titleOf)
  if (tool === 'notion-create-pages' && Array.isArray(args.pages)) {
    const pages = list(args.pages) as Record<string, unknown>[]
    const { pages: _pages, ...where } = args
    return {
      action: 'create',
      targets: pages.map(pageTitle).filter(Boolean),
      lines: [
        ...pages.flatMap(({ content, ...rest }) => [...block('+', rest), ...block('+', content)]),
        ...(Object.keys(where).length > 0 ? block(' ', where) : []),
      ],
    }
  }
  if (tool === 'notion-update-page') {
    const { page_id: _page, command, content_updates, content, new_str, ...rest } = args
    return {
      action: command === 'replace_content' ? 'replace' : 'edit',
      targets,
      lines: [
        ...(list(content_updates) as Record<string, unknown>[]).flatMap((update) => [
          ...block('-', update.old_str),
          ...block('+', update.new_str),
        ]),
        ...block('+', content),
        ...block('+', new_str),
        ...(Object.keys(rest).length > 0 ? block(' ', rest) : []),
      ],
    }
  }
  const columns = tool === 'notion-create-database' ? columnsOf(args.schema) : null
  if (columns) {
    const { schema: _schema, title, ...rest } = args
    return {
      action: 'newDatabase',
      targets: typeof title === 'string' && title ? [title] : [],
      lines: [
        ...columns.flatMap((column) => block('+', column)),
        ...(Object.keys(rest).length > 0 ? block(' ', rest) : []),
      ],
    }
  }
  if (ACTIONS[tool] === 'delete') return { action: 'delete', targets, lines: [] }
  const { page_id: _page, ...rest } = args
  return {
    action: ACTIONS[tool] ?? 'database',
    targets,
    lines: Object.keys(rest).length > 0 ? block(' ', rest) : [],
  }
}

/**
 * The few edits the voice model makes itself, each one call of the tool the
 * editor already has for outside agents. Everything else goes to the assistant
 * panel. Electron-free.
 */

interface SmallEdit {
  name: string
  description: string
  parameters: Record<string, unknown>
  /** the editor's own tool and its arguments, without `document` */
  call(args: Record<string, unknown>): { tool: string; args: Record<string, unknown> }
}

const text = (description?: string) => ({
  type: 'string',
  ...(description ? { description } : {}),
})
const flag = { type: 'boolean' }
const number = (description?: string) => ({
  type: 'number',
  ...(description ? { description } : {}),
})
const fields = (properties: Record<string, unknown>, required: string[]) => ({
  type: 'object',
  properties,
  required,
})

const blocks = {
  type: 'array',
  items: { type: 'integer' },
  description: 'block indexes, from the newest block list',
}
const ALIGN = ['left', 'center', 'right', 'justify']

const ops = (tool: string, list: unknown[]) => ({ tool, args: { ops: list } })
/** only what was given: an absent field means "leave it" */
const given = (args: Record<string, unknown>, names: string[]): Record<string, unknown> =>
  Object.fromEntries(names.filter((name) => args[name] !== undefined).map((n) => [n, args[n]]))

const DOCS: SmallEdit[] = [
  {
    name: 'set_text_style',
    description: 'Change how the text of whole blocks looks. Give only what changes.',
    parameters: fields(
      {
        blocks,
        color: text('#RRGGBB'),
        bold: flag,
        italic: flag,
        underline: flag,
        strike: flag,
        fontSize: number('in points'),
      },
      ['blocks'],
    ),
    call: (args) =>
      ops('apply_ops', [
        {
          op: 'setFont',
          target: { blockIndexes: args.blocks },
          ...given(args, ['color', 'bold', 'italic', 'underline', 'strike', 'fontSize']),
        },
      ]),
  },
  {
    name: 'set_paragraph',
    description: 'Change the alignment or the heading level of whole blocks.',
    parameters: fields(
      {
        blocks,
        align: { type: 'string', enum: ALIGN },
        headingLevel: { type: 'integer', description: '1-6, or 0 for body text' },
      },
      ['blocks'],
    ),
    call: (args) => {
      const target = { blockIndexes: args.blocks }
      return ops('apply_ops', [
        ...(args.align ? [{ op: 'setParagraphFormat', target, align: args.align }] : []),
        ...(args.headingLevel === undefined
          ? []
          : [{ op: 'setHeadingLevel', target, level: args.headingLevel }]),
      ])
    },
  },
  {
    name: 'replace_text',
    description: 'Replace every occurrence of a word or phrase, everywhere or only in some blocks.',
    parameters: fields({ find: text(), replace: text(), blocks }, ['find', 'replace']),
    call: (args) =>
      ops('apply_ops', [
        {
          op: 'findReplace',
          find: args.find,
          replace: args.replace,
          ...(Array.isArray(args.blocks) && args.blocks.length
            ? { target: { blockIndexes: args.blocks } }
            : {}),
        },
      ]),
  },
  {
    name: 'delete_blocks',
    description: 'Delete whole blocks (paragraphs, headings).',
    parameters: fields({ blocks }, ['blocks']),
    call: (args) =>
      ops('apply_ops', [{ op: 'deleteBlocks', target: { blockIndexes: args.blocks } }]),
  },
]

/** A spoken number is a number; "007" and "13800000000000000000" stay text. */
export function cellValue(raw: unknown): unknown {
  const value = typeof raw === 'string' ? raw.trim() : raw
  return typeof value === 'string' && /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(value)
    ? Number(value)
    : raw
}

const sheet = text('worksheet name; left out for the sheet in front')
const SHEETS: SmallEdit[] = [
  {
    name: 'set_cells',
    description:
      'Write values or formulas into one cell or a small block of cells. A value that starts with "=" is a formula.',
    parameters: fields(
      {
        sheet,
        start: text('the cell, or the top left one of a block: "B3"'),
        values: {
          type: 'array',
          items: { type: 'array', items: { type: 'string' } },
          description: 'rows of cells; [["1500"]] for one cell',
        },
      },
      ['start', 'values'],
    ),
    call: (args) =>
      ops('apply_sheet_ops', [
        {
          op: 'set_range',
          ...given(args, ['sheet', 'start']),
          values: (Array.isArray(args.values) ? args.values : []).map((row) =>
            (Array.isArray(row) ? row : [row]).map(cellValue),
          ),
        },
      ]),
  },
  {
    name: 'format_cells',
    description: 'Change how a range of cells looks. Give only what changes.',
    parameters: fields(
      {
        sheet,
        range: text('"B2", "A1:D1"; a whole row or column as the cells in use'),
        bold: flag,
        italic: flag,
        fontColor: text('#RRGGBB'),
        fillColor: text('#RRGGBB'),
        fontSize: number('in points'),
        horizontalAlign: { type: 'string', enum: ['left', 'center', 'right'] },
        numberFormat: text('an Excel format code: "0.00", "0%", "#,##0"'),
      },
      ['range'],
    ),
    call: (args) =>
      ops('apply_sheet_ops', [
        {
          op: 'format_range',
          ...given(args, ['sheet', 'range']),
          format: given(args, [
            'bold',
            'italic',
            'fontColor',
            'fillColor',
            'fontSize',
            'horizontalAlign',
            'numberFormat',
          ]),
        },
      ]),
  },
]

const place = {
  slide: { type: 'integer', description: 'slide index from the newest list, counted from 0' },
  element: text('element id from the newest list'),
}
const SLIDES: SmallEdit[] = [
  {
    name: 'set_element_style',
    description: 'Change how all the text of one element looks. Give only what changes.',
    parameters: fields(
      {
        ...place,
        color: text('#RRGGBB'),
        bold: flag,
        italic: flag,
        underline: flag,
        fontSizePt: number(),
      },
      ['slide', 'element'],
    ),
    call: (args) =>
      ops('apply_slide_ops', [
        {
          op: 'setFont',
          target: { slide: args.slide, el: args.element },
          font: given(args, ['color', 'bold', 'italic', 'underline', 'fontSizePt']),
        },
      ]),
  },
  {
    name: 'set_element_text',
    description: 'Replace the whole text of one text box or shape. Its look stays.',
    parameters: fields(
      {
        ...place,
        paragraphs: { type: 'array', items: { type: 'string' }, description: 'all of the text' },
      },
      ['slide', 'element', 'paragraphs'],
    ),
    call: (args) =>
      ops('apply_slide_ops', [
        {
          op: 'setText',
          target: { slide: args.slide, el: args.element },
          paragraphs: (Array.isArray(args.paragraphs) ? args.paragraphs : []).map((line) => ({
            runs: [{ text: String(line) }],
          })),
        },
      ]),
  },
]

const objects = {
  type: 'array',
  items: { type: 'integer' },
  description: 'object numbers, from the newest list',
}
const board = (list: unknown[]) => ops('apply_whiteboard_ops', list)
const WHITEBOARD: SmallEdit[] = [
  {
    name: 'style_objects',
    description: 'Change how whole objects on the board look. Give only what changes.',
    parameters: fields(
      {
        objects,
        color: text('of the object itself: a note, a shape, a line; #RRGGBB'),
        textColor: text('of its text; #RRGGBB'),
        bold: flag,
        fontSize: number(),
      },
      ['objects'],
    ),
    call: (args) => {
      const id = boardIds(args.objects)
      const look = given(args, ['textColor', 'bold', 'fontSize'])
      return board([
        ...(args.color ? [{ op: 'update', id, color: args.color }] : []),
        ...(Object.keys(look).length ? [{ op: 'style', id, ...look }] : []),
      ])
    },
  },
  {
    name: 'set_object_text',
    description: 'Replace the whole text of one object on the board, or the label of a connector.',
    parameters: fields(
      {
        object: { type: 'integer', description: 'its number, from the newest list' },
        text: text(),
      },
      ['object', 'text'],
    ),
    call: (args) => board([{ op: 'update', id: boardIds([args.object]), text: args.text }]),
  },
  {
    name: 'move_objects',
    description:
      'Move objects on the board by a distance in board pixels. Connectors follow what they are attached to.',
    parameters: fields(
      { objects, right: number('negative moves left'), down: number('negative moves up') },
      ['objects'],
    ),
    call: (args) =>
      board([
        {
          op: 'move',
          id: boardIds(args.objects),
          dx: Number(args.right) || 0,
          dy: Number(args.down) || 0,
        },
      ]),
  },
  {
    name: 'delete_objects',
    description: 'Delete objects from the board.',
    parameters: fields({ objects }, ['objects']),
    call: (args) => board([{ op: 'delete', id: boardIds(args.objects) }]),
  },
  {
    name: 'add_note',
    description: 'Put one sticky note with a text on the board, clear of what is there.',
    parameters: fields(
      {
        text: text(),
        x: number('left edge in board pixels'),
        y: number('top edge in board pixels; a note is 180 wide and 150 high'),
        color: text('#RRGGBB; left out for the usual yellow'),
      },
      ['text', 'x', 'y'],
    ),
    call: (args) =>
      board([{ op: 'add', shape: 'note', ...given(args, ['text', 'x', 'y', 'color']) }]),
  },
]

const BY_KIND: Record<string, SmallEdit[]> = {
  docs: DOCS,
  sheets: SHEETS,
  slides: SLIDES,
  whiteboard: WHITEBOARD,
}
export const smallEdits = (kind: string): SmallEdit[] => BY_KIND[kind] ?? []

/** A deck as the voice model needs it: what is where and what it says, in few words. */
export function deckList(raw: string): string {
  const deck = JSON.parse(raw) as {
    slides?: Array<{ index: number; elements?: Array<Record<string, unknown>> }>
  }
  return (deck.slides ?? [])
    .map((slide) =>
      [
        `Slide index ${slide.index} (the user's slide ${slide.index + 1}):`,
        ...(slide.elements ?? []).map(
          (el) =>
            `  ${String(el.id)}|${String(el.type)}|${String(el.text ?? '').replace(/\n/g, ' / ')}`,
        ),
      ].join('\n'),
    )
    .join('\n')
}

/**
 * A number for each object, in place of an id too long to repeat without a slip.
 * It is never given to another object, so a call made before the newest list still fits.
 */
const numbers = new Map<string, number>()
const numberOf = (id: string): number => {
  const number = numbers.get(id) ?? numbers.size + 1
  numbers.set(id, number)
  return number
}
function boardIds(given: unknown): string[] {
  const wanted = (Array.isArray(given) ? given : [given]).map(Number)
  const ids = wanted.map((number) => [...numbers].find(([, known]) => known === number)?.[0])
  if (!ids.length || ids.some((id) => !id)) {
    throw new Error('Not done: use the object numbers of the newest list.')
  }
  return ids as string[]
}

/** The page of a board in front, one object a line. */
export function boardList(raw: string): string {
  const { page, pages, objects } = JSON.parse(raw) as {
    page?: number
    pages?: number
    objects: Array<Record<string, unknown>>
  }
  // numbered first: a connector may be listed before what it joins
  for (const { id } of objects) numberOf(String(id))
  const end = (id: unknown) => (id ? numberOf(String(id)) : '?')
  return [
    ...(pages ? [`Page ${page} of ${pages}.`] : []),
    'number|kind|x,y width x height|color|text',
    ...objects.map((object) =>
      [
        numberOf(String(object.id)),
        object.from || object.to
          ? `${String(object.type)} from ${end(object.from)} to ${end(object.to)}`
          : object.type,
        `${[object.x, object.y].map((at) => Math.round(Number(at))).join(',')} ${[object.width, object.height].map((size) => Math.round(Number(size))).join(' x ')}`,
        object.color,
        String(object.text ?? '').replace(/\n/g, ' / '),
      ].join('|'),
    ),
  ].join('\n')
}

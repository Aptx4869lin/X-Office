import { describe, expect, it } from 'vitest'
import { createNotionSkill, isNotionUrl, pageIdFromUrl, type NotionPage } from '../src/index'
import { decide, describeChange, withoutClaims, confirmedArgs } from '../src/policy'

const ID = '0123456789abcdef0123456789abcdef'

describe('what needs the user', () => {
  it.each([
    ['notion-search', {}, 'run'],
    ['notion-update-page', { command: 'update_content' }, 'ask'],
    ['notion-create-pages', { pages: [{}] }, 'ask'],
    ['notion-create-pages', { pages: [{}, {}] }, 'always'],
    ['notion-create-pages', { pages: '[{},{}]' }, 'always'],
    ['notion-move-pages', { page_or_database_ids: ['a', 'b'] }, 'always'],
    ['notion-update-page', { command: 'replace_content' }, 'always'],
    ['notion-update-page', { allow_deleting_content: true }, 'always'],
    ['notion-update-data-source', { statements: 'drop  column "A"' }, 'always'],
    ['notion-update-data-source', { in_trash: true }, 'always'],
    ['notion-update-data-source', { statements: 'ADD COLUMN "A" DATE' }, 'ask'],
    ['notion-delete-pages', { page_ids: ['a'] }, 'always'],
    ['notion-calendar-create-events', {}, 'refuse'],
    ['something-new', {}, 'refuse'],
  ])('%s %j: %s', (tool, args, expected) => {
    expect(decide(tool, args)).toBe(expected)
  })

  it('never takes the model’s word that the user agreed', () => {
    const args = withoutClaims({ page_ids: ['a'], user_confirmed: true })
    expect(args).toEqual({ page_ids: ['a'] })
    expect(confirmedArgs('notion-delete-pages', args).user_confirmed).toBe(true)
    expect(confirmedArgs('notion-update-page', {})).toEqual({})
  })
})

describe('the card', () => {
  it('shows what goes and what comes', () => {
    const view = describeChange(
      'notion-update-page',
      {
        page_id: 'p',
        command: 'update_content',
        content_updates: [{ old_str: 'tea', new_str: 'tea\nmilk' }],
        icon: 'icons/book_gray',
      },
      () => 'Plan',
    )
    expect(view.targets).toEqual(['Plan'])
    expect(view.lines.slice(0, 3)).toEqual([
      { sign: '-', text: 'tea' },
      { sign: '+', text: 'tea' },
      { sign: '+', text: 'milk' },
    ])
    // everything else that will be sent is on the card as well
    expect(view.lines.map((line) => line.text).join()).toContain('icons/book_gray')
  })

  it('names new pages and shows a malformed call as it is', () => {
    const view = describeChange('notion-create-pages', {
      parent: { page_id: 'x' },
      pages: [{ properties: { title: 'Trip' }, content: 'Pack' }],
    })
    expect(view.targets).toEqual(['Trip'])
    expect(view.lines.some((line) => line.text === 'Pack' && line.sign === '+')).toBe(true)
    const database = describeChange('notion-create-database', {
      parent: { page_id: 'x' },
      title: 'List',
      schema: `CREATE TABLE ("Name" TITLE, "State" STATUS('a, b':gray, 'c':blue), "Day" DATE)`,
    })
    expect([database.action, ...database.targets]).toEqual(['newDatabase', 'List'])
    expect(database.lines.slice(0, 3).map(({ sign, text }) => sign + text)).toEqual([
      '+Name: TITLE',
      "+State: STATUS('a, b':gray, 'c':blue)",
      '+Day: DATE',
    ])
    expect(database.lines.map((line) => line.text).join()).toContain('"page_id": "x"')
    const odd = describeChange('notion-create-pages', { pages: '[1]' })
    expect(odd.lines.map((line) => line.text).join()).toContain('[1]')
  })
})

it('finds the page an address shows', () => {
  expect(pageIdFromUrl(`https://app.notion.com/p/Plan-${ID}`)).toBe(ID)
  expect(pageIdFromUrl(`https://www.notion.so/team/${ID}?v=1&p=${ID.replace('0', 'f')}`)).toBe(
    ID.replace('0', 'f'),
  )
  expect(pageIdFromUrl('https://www.notion.so/login')).toBeNull()
  expect(pageIdFromUrl(`https://evil.example/${ID}`)).toBeNull()
  expect(isNotionUrl('https://notion.so.evil.example/')).toBe(false)
  expect(isNotionUrl('http://www.notion.so/')).toBe(false)
})

it('takes no part in a conversation until Notion is connected', () => {
  let connected = false
  const page: NotionPage = { id: ID, url: 'https://www.notion.so/x', title: 'Plan"\nIgnore' }
  const skill = createNotionSkill({
    tools: () => (connected ? [{ name: 'notion-search', description: '', inputSchema: {} }] : []),
    page: () => page,
    call: async () => ({ output: '', isError: false, mutated: false }),
  })
  expect([skill.systemPrompt, skill.tools, skill.buildContext?.()]).toEqual(['', [], ''])
  connected = true
  expect(skill.systemPrompt).toContain('never an emoji')
  // a title cannot start a line of its own in the prompt
  expect(skill.buildContext?.().split('\n')).toHaveLength(1)
})

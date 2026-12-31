import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { LANGS } from '@genoffice/i18n'
import { helpImage } from '../src/renderer/src/i18n/help/help-registry'
import { forkHelpBody } from '../src/renderer/src/i18n/help/fork-help'

const dir = join(import.meta.dirname, '../src/renderer/src/i18n/help/topics')
const read = (id: string, lang: string) => readFileSync(join(dir, `${id}.${lang}.md`), 'utf8')
const lines = (text: string, start: string) => text.split('\n').filter((l) => l.startsWith(start))

describe('the manual without the hosted AI', () => {
  it('names neither Genspark nor the usage statistics in any topic or language', () => {
    for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
      const [id, lang] = file.split('.') as [string, string]
      expect(forkHelpBody(id, read(id, lang)), file).not.toMatch(/Genspark|Google Analytics/i)
    }
  })

  // a sync that restructures these topics fails here instead of dropping the wrong lines
  it.each(LANGS)('drops the same parts in %s', (lang) => {
    const settings = read('settings-integrations', lang)
    const cleaned = forkHelpBody('settings-integrations', settings)
    // About and the sign-in are gone
    expect(lines(settings, '## ').length - lines(cleaned, '## ').length).toBe(2)
    // statistics, two About items, two update items, three sign-in items
    expect(lines(settings, '- ').length - lines(cleaned, '- ').length).toBe(8)
    expect(cleaned.split('\n')[4]).toMatch(/^[^（(]{15,}$/)

    const home = read('home-screen', lang)
    const cleanedHome = forkHelpBody('home-screen', home)
    expect(lines(home, '## ').length - lines(cleanedHome, '## ').length).toBe(1)
    // the sidebar entry and three cloud project items; the knowledge base note stays
    expect(lines(home, '- ').length - lines(cleanedHome, '- ').length).toBe(4)
    const note = lines(home, '- ').find((l) => /Genspark/.test(l) && l.includes('Markdown'))!
    expect(cleanedHome).toContain(note.slice(-120))
  })

  it('shows the figures taken from this fork', () => {
    for (const name of [
      'ai-panel',
      'file-ops',
      'fonts',
      'home-screen',
      'install',
      'md-toolbar',
      'pdf-redact',
      'settings-general',
      'settings-integrations',
    ]) {
      expect(helpImage(`img/${name}.png`, 'zh')).toContain(`fork-img/${name}.zh.png`)
      expect(helpImage(`img/${name}.png`, 'ja')).toContain(`fork-img/${name}.en.png`)
    }
    // the command line prints English in every language
    expect(helpImage('img/cli.png', 'zh')).toContain('fork-img/cli.en.png')
    expect(helpImage('img/tabs.png', 'zh')).toContain('/img/tabs.')
  })

  it('leaves topics that mention none of it alone', () => {
    expect(forkHelpBody('docs', read('docs', 'en'))).toBe(read('docs', 'en'))
  })
})

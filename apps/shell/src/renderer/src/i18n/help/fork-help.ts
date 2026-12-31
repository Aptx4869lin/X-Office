/**
 * The manual without what this fork removed: the hosted Genspark AI and its
 * sign-in, the usage statistics and the update check.
 *
 * The official topic files stay as they are, so a sync brings no conflicts in
 * 23 languages. The rules go by names every edition shares, never by prose.
 */

const HOSTED = 'Genspark'

/** Lead of a list item: `- **Genspark hosted**: …` */
const HOSTED_ITEM = /^- \*\*[^*]*Genspark[^*]*\*\*/
/** An aside in ASCII or full-width brackets that names the hosted service. */
const HOSTED_ASIDE = /\s*[（(][^（）()]*Genspark[^（）()]*[）)]/g
/** `- Requires signing in to Genspark. …`; Thai ends a sentence with a space. */
const HOSTED_FIRST_SENTENCE = /^- [^.。।]*Genspark(?:[^.。।]*[.。।]\s*|\s+)(?=\S)/
/** The usage statistics switch. */
const REMOVED_SETTING = /^- .*Google Analytics/
/** The download link; this fork's builds are not on the official page. */
const OFFICIAL_REPO = 'genspark-ai/genoffice'
const FORK_REPO = 'Aptx4869lin/X-Office'

function cleanLine(line: string): string | null {
  if (!line.includes(HOSTED)) return line
  if (HOSTED_ITEM.test(line)) return null
  return line
    .replace(HOSTED_ASIDE, '')
    .replace(HOSTED_FIRST_SENTENCE, '- ')
    .replaceAll(HOSTED, 'AI')
}

/** The settings topic opens with the sign-in row and a list of six sections. */
function settingsIntro(line: string): string {
  const aside = line.search(/\s*[（(]/)
  if (aside < 0) return line
  const end = /[.。।]$/.exec(line)?.[0] ?? ''
  return line.slice(0, aside) + end
}

export function forkHelpBody(id: string, body: string): string {
  // [0] is the title; every other part is one section, heading first
  let sections = body.replaceAll(OFFICIAL_REPO, FORK_REPO).split(/^(?=## )/m)
  if (id === 'settings-integrations') {
    // About, default apps, notices and updates, sign-in: found by the last one,
    // since only its heading is the same in every language
    const signIn = sections.findIndex((s) => s.split('\n', 1)[0]!.includes(HOSTED))
    sections = sections.map((section, i) => {
      let items = 0
      return section
        .split('\n')
        .filter((line) => {
          if (REMOVED_SETTING.test(line)) return false
          if (!line.startsWith('- ')) return true
          // the About items (star button, update channel) do not exist here
          if (i === signIn - 3) return false
          // notices and updates: only the notices are left
          return i !== signIn - 1 || ++items === 1
        })
        .map((line, n) => (i === 1 && n === 2 ? settingsIntro(line) : line))
        .join('\n')
    })
  }
  return sections
    .filter((section, i) => {
      const [heading, ...rest] = section.split('\n')
      return i === 0 || (!heading!.includes(HOSTED) && rest.some((line) => line.trim()))
    })
    .map((section) =>
      section
        .split('\n')
        .map(cleanLine)
        .filter((line) => line !== null)
        .join('\n'),
    )
    .join('')
}

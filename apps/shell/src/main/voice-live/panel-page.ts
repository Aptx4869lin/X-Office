/** What runs inside an editor's page, for its assistant panel. Electron-free. */

/** Hands a request to the panel, which stays as open or closed as the user has it. */
export const askPanelJs = (detail: unknown): string =>
  `void window.dispatchEvent(Object.assign(new CustomEvent('genoffice:ask-assistant', { detail: ${JSON.stringify(detail)} }), { quiet: true }))`

/** The words of the question card's own buttons. */
export const ASK_BUTTONS_JS = `(() => {
  const words = (selector) => {
    const button = document.querySelector('.ai-clarify-card ' + selector)
    return (button?.querySelector('span') ?? button)?.textContent?.trim() ?? ''
  }
  return { yes: words('.ai-clarify-submit') || words('.ai-clarify-next'), no: words('.ai-clarify-skip') }
})()`

/** The change to Notion that waits first; the card gets a key, so that an answer finds the same one. */
export const NOTION_ASK_JS = `(() => {
  const card = document.querySelector('.ntn-card')
  if (!card) return null
  card.dataset.ask ??= crypto.randomUUID()
  const words = (selector) => card.querySelector(selector)?.textContent?.trim() ?? ''
  const targets = [...card.querySelectorAll('li')].map((item) => ({ sign: ' ', text: item.textContent }))
  const lines = [...card.querySelectorAll('.ntn-lines > div')].map((line) => ({
    sign: line.firstElementChild?.textContent ?? ' ',
    text: line.lastElementChild?.textContent ?? '',
  }))
  return {
    key: card.dataset.ask,
    approval: true,
    title: words('b'),
    lines: [...targets, ...lines].slice(0, 60).map(({ sign, text }) => ({ sign, text: text.slice(0, 200) })),
    options: [],
    multi: false,
    yes: words('.ntn-row .ntn-primary'),
    no: words('.ntn-row .ntn-btn:not(.ntn-primary)'),
  }
})()`

export const notionReplyJs = (key: string, allow: boolean): string => `(() => {
  const card = [...document.querySelectorAll('.ntn-card')].find((el) => el.dataset.ask === ${JSON.stringify(key)})
  const button = card?.querySelector(${JSON.stringify(allow ? '.ntn-row .ntn-primary' : '.ntn-row .ntn-btn:not(.ntn-primary)')})
  button?.click()
  return Boolean(button)
})()`

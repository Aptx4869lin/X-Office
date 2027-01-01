import type { PanelLook, PanelPort, PanelQuestionView } from './panel-tasks'
import { text } from './i18n/strings'
import { askPanelJs, NOTION_ASK_JS, notionReplyJs } from './panel-page'

/**
 * The assistant beside Notion, as live voice reaches it. A change is allowed here
 * only with an answer of the user's, which `live-voice.ts` sees to. Electron-free.
 */

const LOOK_JS = `(() => {
  if (!document.querySelector('.ai-input-box')) return null
  const words = (el) => {
    const copy = el?.cloneNode(true)
    copy?.querySelectorAll('.kb-ask-tools, .kb-ask-actions, .ntn-undo, button').forEach((part) => part.remove())
    return (copy?.textContent ?? '').trim().slice(-300)
  }
  const errors = [...document.querySelectorAll('.kb-ask-error')]
  return {
    busy: Boolean(document.querySelector('.ai-stop-btn')),
    rollbacks: document.querySelectorAll('.ntn-undo > button').length,
    errors: errors.length,
    error: words(errors.at(-1)),
    answer: words([...document.querySelectorAll('.kb-ask-assistant')].at(-1)),
  }
})()`

/** the second button of the card leaves Notion as it is */
const DENY_JS = `document.querySelectorAll('.ntn-card').forEach((card) => card.querySelector('.ntn-row .ntn-btn:not(.ntn-primary)')?.click())`
const STOP_JS = `void document.querySelector('.ai-stop-btn')?.click()`

/** Presses the newest undo button and waits for what comes of it. */
const UNDO_JS = `(async () => {
  const button = [...document.querySelectorAll('.ntn-undo > button:not([disabled])')].at(-1)
  if (!button) return 'none'
  const answer = button.closest('.kb-ask-msg')
  button.click()
  for (let looks = 0; looks < 150; looks += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    if (answer.querySelector('.ntn-undo-ask')) return 'ask'
    if (answer.querySelector('.ntn-undo-failed')) return 'failed'
    if (answer.querySelector('.ntn-undo > span')) return 'done'
  }
  return 'failed'
})()`

export function notionPanel(page: {
  gone(): boolean
  run(script: string): Promise<unknown>
}): PanelPort {
  const { gone, run } = page
  return {
    gone,
    send: async (request, attach) => {
      if (attach) throw new Error('A file cannot be handed over in the Notion tab.')
      await run(askPanelJs(request))
    },
    look: () => run(LOOK_JS) as Promise<PanelLook | null>,
    question: async () => {
      const ask = (await run(NOTION_ASK_JS)) as Omit<PanelQuestionView, 'text'> | null
      return ask && { ...ask, text: ask.title }
    },
    answer: async (key, { yes }) =>
      (await run(notionReplyJs(key, yes))) ? 'answered' : 'that change no longer waits',
    skipQuestion: async () => void (await run(DENY_JS)),
    acceptPlan: async () => {},
    pressStop: async () => void (await run(STOP_JS)),
    rollBack: async () => {
      const outcome = await run(UNDO_JS)
      if (outcome === 'ask') throw new Error(text('undoAsk'))
      if (outcome === 'failed') throw new Error(text('undoFailed'))
      return outcome === 'done'
    },
  }
}

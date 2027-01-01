import type { Lang } from '@genoffice/i18n'
import type { VoiceAsk, VoiceAskReply, VoiceBackState } from '../../../shared/voice-api'
import { voiceBarStrings } from './i18n/strings-bar'
import './voice-bar.css'

/**
 * The looks of the voice window: a small bar that opens into a panel with the
 * record and the text box. With live voice the microphone and the edge of the
 * card show how the model that listens stands, and the words are about the one
 * that works in the chat panel; else they are what was said and how that stands.
 */

const RESULT_MS = 4000
const ERROR_MS = 9000
/** how long an outcome of the chat panel's assistant stays before it reads as idle */
const ENDED_MS = 12_000
/** how long the panel takes to rise from the bar */
const OPEN_MS = 280
/** below this the microphone hears nobody, and its wave goes by itself */
const QUIET_LEVEL = 0.3
/** words heard this lately mean that the user is still speaking */
const HEARING_MS = 900
/** how long the listening model is taken to think about what it heard */
const THINKING_MS = 5000
/** how long the edge tells that it did something */
const FLASH_MS = 1600
const BAR_HEIGHT = 64
/** more than the window gives: it goes as high as there is room */
const PANEL_HEIGHT = 460
/** lines of a change shown in the bar; all of it is in the side panel */
const ASK_LINES = 3
const ANSWERED_MS = 420
const IDLE: VoiceBackState = { state: 'idle', request: '', waiting: 0 }

const short = (text: string): string => text.split('\n')[0] ?? ''

export function createVoiceBar(
  resize: (height: number) => Promise<void>,
  answer: (key: string, reply: VoiceAskReply) => void,
) {
  const body = document.body
  const card = document.getElementById('card')!
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  const mic = document.getElementById('mic')!
  const expand = document.getElementById('expand') as HTMLButtonElement
  const close = document.getElementById('close') as HTMLButtonElement
  const first = document.getElementById('said')!
  const second = document.getElementById('state')!
  const askBox = document.getElementById('ask')!
  const askBody = document.getElementById('ask-body')!
  let strings = voiceBarStrings('en')
  let open = new URLSearchParams(location.search).get('open') === '1'
  /** the panel is in the page: it stays there until it has sunk back into the bar */
  let shown = open
  let rising: Animation | null = null
  let arranging = 0
  let ask: VoiceAsk | null = null
  /** the question is in the page, until it has sunk back too */
  let askShown = false
  let askTimer = 0
  let live = false
  let listening = false
  let ready = false
  let words = ''
  let stateText = ''
  let documentTitle = ''
  let busy = false
  let result = ''
  let failed = false
  let says = false
  /** what the listening model is at with the last words, until it is over */
  let hears: '' | 'hearing' | 'thinking' | 'done' = ''
  let hearsTimer = 0
  let timer = 0
  let back = IDLE
  let backTimer = 0

  /** `state` tells a change worth a movement from words that only grow */
  function line(row: HTMLElement, parts: string[], state: string): void {
    const text = row.querySelector('span')!
    row.hidden = !parts.some(Boolean)
    text.textContent = parts.filter(Boolean).join(' \u00b7 ')
    if (row.dataset.now === state) return
    const first = row.dataset.now === undefined
    row.dataset.now = state
    if (first || still.matches) return
    text.animate([{ opacity: 0, translate: '0 7px' }, {}], { duration: 220, easing: 'ease-out' })
  }

  const cardHeight = () => card.getBoundingClientRect().height

  /** Lets the card grow to a height, or sink back to one. */
  async function move(from: number, to: number): Promise<void> {
    rising?.cancel()
    const round = (height: number) => (height > BAR_HEIGHT ? '22px' : '32px')
    rising = card.animate(
      [
        { height: `${from}px`, borderRadius: round(from) },
        { height: open ? '100%' : `${to}px`, borderRadius: round(to) },
      ],
      {
        duration: still.matches ? 0 : OPEN_MS,
        // a question comes up with a little spring, to be noticed
        easing:
          ask && to > from ? 'cubic-bezier(0.3, 1.35, 0.5, 1)' : 'cubic-bezier(0.3, 0.8, 0.3, 1)',
        fill: 'forwards',
      },
    )
    // rejected when another height was asked for meanwhile
    await rising.finished.catch(() => {})
  }

  /** Brings the window and the card to what is to be seen now: the bar, a question over it, or the panel. */
  async function arrange(): Promise<void> {
    const mine = ++arranging
    const from = cardHeight()
    const growing = open || (ask !== null && !shown)
    // held while the window makes room, so that nothing jumps
    card.style.height = `${from}px`
    if (ask) askShown = true
    render()
    const to = open ? PANEL_HEIGHT : BAR_HEIGHT + (ask ? askBody.offsetHeight : 0)
    if (growing || to > from) await resize(Math.max(to, Math.ceil(from)))
    if (mine !== arranging) return
    if (open) shown = true
    render()
    const log = document.getElementById('log')!
    if (open) log.scrollTop = log.scrollHeight
    await move(from, to)
    if (mine !== arranging) return
    shown = open
    askShown = ask !== null
    card.style.height = ''
    render()
    rising?.cancel()
    if (open) log.scrollTop = log.scrollHeight
    // once more at the last height, also for the shadow
    await resize(to)
  }

  /** One line of a change that tells a reader something: no brackets of a data structure. */
  const telling = ({ text }: VoiceAsk['lines'][number]) =>
    text.trim() !== '' && !/^\s*([{}[\]]|"[\w-]+":)/.test(text)

  function reply(given: Partial<VoiceAskReply>): void {
    if (ask) answer(ask.key, { yes: true, choices: [], other: '', ...given })
  }

  function askButton(text: string, kind: string, press: (button: HTMLButtonElement) => void) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = kind
    button.textContent = text
    button.addEventListener('click', () => press(button))
    return button
  }

  function drawAsk(next: VoiceAsk): void {
    document.getElementById('ask-title')!.textContent = next.title
    // text sent along to be found again is no change: it is both taken out and put in
    const same = ({ sign, text }: VoiceAsk['lines'][number]) =>
      next.lines.some((line) => line.text === text && line.sign + sign in { '+-': 1, '-+': 1 })
    const told = next.approval
      ? next.lines.filter((line) => telling(line) && !same(line))
      : next.lines
    const changes = told.some(({ sign }) => sign.trim()) ? told.filter((l) => l.sign.trim()) : told
    const rows = changes.slice(0, ASK_LINES).map(({ sign, text }) => {
      const row = document.createElement('div')
      row.dataset.sign = sign.trim()
      const words = document.createElement('span')
      words.textContent = text
      row.append(words)
      return row
    })
    if (changes.length > ASK_LINES) {
      const more = document.createElement('div')
      more.textContent = `+ ${changes.length - ASK_LINES} \u2026`
      rows.push(more)
    }
    document.getElementById('ask-lines')!.replaceChildren(...rows)
    const chosen = () =>
      [...askBody.querySelectorAll('.option[aria-pressed="true"]')].map(
        (el) => el.textContent ?? '',
      )
    const buttons = next.options.map((option) =>
      askButton(option, 'option', (button) => {
        if (!next.multi) return reply({ choices: [option] })
        button.ariaPressed = String(button.ariaPressed !== 'true')
      }),
    )
    if (next.multi) for (const button of buttons) button.ariaPressed = 'false'
    if (next.no) buttons.push(askButton(next.no, 'no', () => reply({ yes: false })))
    if (next.yes && (next.approval || next.multi)) {
      buttons.push(
        askButton(next.yes, 'yes', () => {
          const choices = chosen()
          if (next.approval || choices.length) reply({ choices })
        }),
      )
    }
    buttons.forEach((button, index) => button.style.setProperty('--nth', String(index)))
    document.getElementById('ask-options')!.replaceChildren(...buttons)
    delete askBody.dataset.answered
  }

  function setAsk(next: VoiceAsk | null): void {
    if (next?.key === ask?.key) return
    window.clearTimeout(askTimer)
    ask = next
    if (next) drawAsk(next)
    // the answer is seen on its button before the question goes
    const wait = !next && askBody.dataset.answered && !still.matches ? ANSWERED_MS : 0
    askTimer = window.setTimeout(() => void arrange(), wait)
  }

  function render(): void {
    body.dataset.open = String(shown)
    body.dataset.live = String(live)
    body.dataset.asking = String(askShown)
    askBox.hidden = !askShown
    const working = back.state === 'working' || back.state === 'asking'
    body.dataset.busy = String(busy || working)
    expand.title = expand.ariaLabel = open ? strings.collapse : strings.expand
    expand.ariaExpanded = String(open)
    close.title = close.ariaLabel = strings.close
    body.dataset.front = !live
      ? ''
      : failed
        ? 'failed'
        : hears || (!listening ? 'off' : ready ? 'listening' : 'connecting')
    first.dataset.failed = String(live && failed)
    second.dataset.failed = String(!live && failed)
    first.dataset.back = second.dataset.back = ''
    if (!live) {
      line(first, [words || stateText], '')
      line(second, [result || (words ? stateText : documentTitle)], result)
      return
    }
    // in words only for the pointer: to the eye it is the microphone that tells
    mic.title = listening
      ? `${ready ? stateText : strings.connecting} \u00b7 ${mic.ariaLabel}`
      : (mic.ariaLabel ?? '')
    const state = [
      strings[back.state],
      back.waiting ? strings.waiting.replace('{n}', String(back.waiting)) : '',
    ]
    // what went wrong and what it answers cannot be told by a movement
    const message = failed || says ? result : ''
    const row = message ? second : first
    row.dataset.back = back.state
    if (message) {
      line(first, [message], message)
      line(second, [...state, short(back.request)], `${back.state} ${back.request}`)
    } else {
      line(first, state, `${back.state} ${back.request}`)
      line(second, [short(back.request)], back.request)
    }
  }

  async function setOpen(next: boolean): Promise<void> {
    if (open === next) return
    open = next
    const arranged = arrange()
    if (next) document.getElementById('text')?.focus()
    await arranged
    if (open && next) document.getElementById('text')?.focus()
  }

  function clearResult(): void {
    window.clearTimeout(timer)
    result = ''
    failed = says = false
  }

  function setHears(next: typeof hears): void {
    window.clearTimeout(hearsTimer)
    hears = next
    if (!next) return
    const ms = { hearing: HEARING_MS, thinking: THINKING_MS, done: FLASH_MS }[next]
    hearsTimer = window.setTimeout(() => {
      setHears(next === 'hearing' ? 'thinking' : '')
      render()
    }, ms)
  }

  expand.addEventListener('click', () => void setOpen(!open))
  close.addEventListener('click', () => window.close())
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.isComposing) void setOpen(false)
  })
  render()

  return {
    open: () => void setOpen(true),
    outcome(text: string, error = false, own = false): void {
      clearResult()
      setHears(error ? '' : 'done')
      says = own
      result = short(text)
      failed = error
      timer = window.setTimeout(
        () => {
          clearResult()
          render()
        },
        error || own ? ERROR_MS : RESULT_MS,
      )
      render()
    },
    language(lang: Lang): void {
      strings = voiceBarStrings(lang)
      render()
    },
    words(text: string): void {
      words = text
      // what is being said now matters more than what came of the sentence before
      if (text && live) {
        clearResult()
        setHears('hearing')
      }
      render()
    },
    state(text: string, now: { busy: boolean; listening: boolean }): void {
      stateText = text
      ;({ busy, listening } = now)
      render()
    },
    live(on: boolean): void {
      live = on
      render()
    },
    front(now: boolean): void {
      ready = now
      render()
    },
    back(next: VoiceBackState): void {
      window.clearTimeout(backTimer)
      back = next
      // handed over: what it heard is dealt with
      if (next.state === 'working') setHears('')
      setAsk(next.ask ?? null)
      if (next.state === 'done' || next.state === 'stopped') {
        backTimer = window.setTimeout(() => {
          back = IDLE
          render()
        }, ENDED_MS)
      }
      render()
    },
    answered(key: string, yes: boolean, choices: string[]): void {
      // the next question may be up already
      if (key !== ask?.key) return
      askBody.dataset.answered = yes ? 'yes' : 'no'
      for (const button of askBody.querySelectorAll('button')) {
        const chosen = choices.length
          ? choices.includes(button.textContent ?? '')
          : button.className === (yes ? 'yes' : 'no')
        button.disabled = true
        button.dataset.chosen = String(chosen)
      }
    },
    document(title: string): void {
      documentTitle = title
      render()
    },
    level(value: number): void {
      body.dataset.quiet = String(value < QUIET_LEVEL)
      body.style.setProperty('--level', value.toFixed(2))
    },
  }
}

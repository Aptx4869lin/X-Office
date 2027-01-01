import type { VoiceAsk, VoiceAskReply, VoiceBackState } from '../../shared/voice-api'
import { text } from './i18n/strings'

/**
 * Requests for the assistant panels, one line of them for each document: a
 * panel drops what arrives while it is working, so the next one waits for the
 * one before. Electron-free.
 */

/** A change to allow waits as long as it takes; a question is left to the assistant after a while. */
export interface PanelQuestionView extends VoiceAsk {
  /** the whole of it in words */
  text: string
}

/** One document's assistant panel, as the shell can reach it. */
export interface PanelPort {
  gone(): boolean
  send(request: string, attach?: string): Promise<void>
  /** null when the panel cannot be seen for now, which tells nothing about its work */
  look(): Promise<PanelLook | null>
  question(): Promise<PanelQuestionView | null>
  skipQuestion(): Promise<void>
  /** 'answered', 'skipped', or why it was not */
  answer(key: string, reply: VoiceAskReply): Promise<string>
  acceptPlan(): Promise<void>
  pressStop(): Promise<void>
  /** puts the document back to before the newest request that can be taken back */
  rollBack(): Promise<boolean>
}

export interface PanelLook {
  busy: boolean
  /** requests in the chat that can be rolled back */
  rollbacks: number
  errors: number
  error: string
  answer: string
}

export interface PanelTask {
  request: string
  attach?: string
  /** of a request this one corrects, which was stopped halfway */
  instead?: string
  state: 'queued' | 'running' | 'stopping'
  /** what it waits to hear from the user, and since when */
  ask?: VoiceAsk
  askedAt?: number
}

interface Line {
  port: PanelPort
  tasks: PanelTask[]
  working: Promise<void> | null
}

export interface PanelTasksDeps {
  say(line: string, kind: 'note' | 'error'): void
  /** the panel waits for an answer of the user's */
  onQuestion(tab: string, question: PanelQuestionView): void
  /** a request ended; `undoable` when the panel can take it back whole */
  onEnd(tab: string, undoable: boolean): void
  onState(state: VoiceBackState): void
  onAnswered(key: string, reply: VoiceAskReply): void
}

const LOOK_MS = 400
/** idle looks in a row that mean it is over: a panel is idle for a moment between two steps */
const QUIET_LOOKS = 5
const START_MS = 15_000
const QUESTION_MS = 45_000
const STOP_MS = 5000

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const short = (request: string) => (request.length > 60 ? `${request.slice(0, 60)}\u2026` : request)

/** links as their words: an address is nothing to read here */
const plain = (answer: string) => answer.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1')

export class PanelTasks {
  private readonly lines = new Map<string, Line>()

  constructor(private readonly deps: PanelTasksDeps) {}

  list(tab: string): PanelTask[] {
    return this.lines.get(tab)?.tasks ?? []
  }

  add(tab: string, port: PanelPort, request: string, attach?: string): 'started' | 'queued' {
    return this.put(tab, port, { request, ...(attach ? { attach } : {}), state: 'queued' }, false)
  }

  /** In place of the newest request that is not done; an ordinary one when there is none. */
  correct(tab: string, port: PanelPort, request: string): 'replaced' | 'started' | 'queued' {
    const last = this.list(tab).at(-1)
    if (last?.state === 'queued') {
      last.request = request
      return 'replaced'
    }
    if (last?.state !== 'running') return this.add(tab, port, request)
    last.state = 'stopping'
    this.put(tab, port, { request, instead: last.request, state: 'queued' }, true)
    return 'replaced'
  }

  /** The question of a document's assistant that waits for the user. */
  asked(tab: string): { ask: VoiceAsk; at: number } | null {
    const task = this.list(tab)[0]
    return task?.ask ? { ask: task.ask, at: task.askedAt ?? 0 } : null
  }

  /** Gives the user's answer to the question with this key, and to no other. */
  async reply(key: string, reply: VoiceAskReply): Promise<string> {
    const line = [...this.lines.values()].find(({ tasks }) => tasks[0]?.ask?.key === key)
    const task = line?.tasks[0]
    if (!line || !task?.ask) return 'that question no longer waits'
    const { approval } = task.ask
    const outcome = await line.port.answer(key, reply)
    if (outcome !== 'answered' && outcome !== 'skipped') return outcome
    if (approval) this.deps.say(text(reply.yes ? 'allowed' : 'declined'), 'note')
    this.deps.onAnswered(key, reply)
    return outcome
  }

  /** Drops what waits and stops what runs; resolves when the panel is at rest. */
  async stop(tab?: string): Promise<boolean> {
    const lines = [...this.lines].filter(([id]) => tab === undefined || id === tab)
    const working = lines.filter(([, line]) => line.tasks.length > 0)
    for (const [, line] of working) {
      // the first is in hand even while it waits for the panel, so it is told rather than dropped
      line.tasks = line.tasks.slice(0, 1)
      line.tasks[0]!.state = 'stopping'
    }
    await Promise.all(working.map(([, line]) => line.working))
    return working.length > 0
  }

  private put(tab: string, port: PanelPort, task: PanelTask, first: boolean) {
    const line = this.lines.get(tab) ?? { port, tasks: [], working: null }
    line.port = port
    this.lines.set(tab, line)
    const waits = line.tasks.length > 0
    if (first) line.tasks.splice(1, 0, task)
    else line.tasks.push(task)
    if (waits) this.deps.say(text('queued', { request: short(task.request) }), 'note')
    line.working ??= this.work(tab, line).finally(() => {
      line.working = null
    })
    this.tellNow()
    return waits ? ('queued' as const) : ('started' as const)
  }

  private tell(state: VoiceBackState['state'], request: string, ask?: VoiceAsk): void {
    // one thing at a time is shown: what another document's assistant does counts as waiting
    const open = [...this.lines.values()].reduce((sum, line) => sum + line.tasks.length, 0)
    this.deps.onState({ state, request, waiting: Math.max(0, open - 1), ...(ask ? { ask } : {}) })
  }

  /** What is being worked on, a question to the user first; an outcome stays shown when there is nothing. */
  private tellNow(): void {
    const heads = [...this.lines.values()].flatMap((line) => line.tasks.slice(0, 1))
    const task = heads.find(({ ask }) => ask) ?? heads[0]
    if (task) this.tell(task.ask ? 'asking' : 'working', task.request, task.ask)
  }

  private async work(tab: string, line: Line): Promise<void> {
    for (let task = line.tasks[0]; task; task = line.tasks[0]) {
      try {
        await this.run(tab, line.port, task)
      } catch (error) {
        this.deps.say(error instanceof Error ? error.message : String(error), 'error')
        this.tell('failed', task.request)
      }
      const done = task
      line.tasks = line.tasks.filter((entry) => entry !== done)
      if (line.port.gone()) {
        line.tasks = []
        this.deps.onState({ state: 'idle', request: '', waiting: 0 })
      }
      this.tellNow()
    }
  }

  private async run(tab: string, port: PanelPort, task: PanelTask): Promise<void> {
    // read through a function: another call changes it while this one waits
    const stopping = () => task.state === 'stopping'
    const request = { request: short(task.request) }
    // the user may have typed a request of their own into the panel
    let before = await port.look()
    while (before?.busy) {
      if (stopping()) await port.pressStop()
      if (port.gone()) return
      await pause(LOOK_MS)
      before = await port.look()
    }
    if (stopping()) return this.tell('stopped', task.request)
    task.state = 'running'
    this.deps.say(text('sent', request), 'note')
    await port.send(
      task.instead
        ? `${task.request}\n\n(This corrects the request before it, which was stopped before it was done: "${task.instead}". Put right whatever that one has already changed and no longer fits.)`
        : task.request,
      task.attach,
    )
    const sent = Date.now()
    let started = false
    let quiet = 0
    let asked = ''
    let askedAt = 0
    let stopAt = 0
    const errors = before?.errors ?? 0
    let now = before
    while (!port.gone()) {
      await pause(LOOK_MS)
      const [look, question] = await Promise.all([port.look(), port.question()])
      if (look) now = look
      started ||= question !== null || Boolean(look && (look.busy || look.errors > errors))
      if (stopping()) {
        stopAt ||= Date.now()
        // pressed again at each look: the button is not there yet right after a request was sent
        await port.pressStop()
        task.ask = undefined
        if (question) await port.skipQuestion()
        if (Date.now() - stopAt > STOP_MS) break
      } else if (question) {
        if (question.key !== asked) {
          asked = question.key
          askedAt = Date.now()
          const line = question.approval ? 'approve' : 'question'
          this.deps.say(text(line, { question: question.text }), 'note')
          const { text: _words, ...ask } = question
          task.ask = ask
          task.askedAt = askedAt
          this.tellNow()
          this.deps.onQuestion(tab, question)
        } else if (!question.approval && Date.now() - askedAt > QUESTION_MS)
          await port.skipQuestion()
      } else {
        if (asked) {
          asked = ''
          task.ask = undefined
          this.tellNow()
        }
        await port.acceptPlan()
      }
      quiet = look && !look.busy && !question ? quiet + 1 : 0
      if (started && quiet >= QUIET_LOOKS) break
      if (!started && Date.now() - sent > START_MS) {
        this.deps.say(text('notStarted', request), 'error')
        this.tell('failed', task.request)
        return
      }
    }
    if (port.gone()) return
    this.deps.onEnd(tab, (now?.rollbacks ?? 0) > (before?.rollbacks ?? 0))
    if (stopping()) {
      this.deps.say(text('stopped', request), 'note')
      this.tell('stopped', task.request)
    } else if (now && now.errors > errors) {
      this.deps.say(`${text('failed', request)}\n${now.error}`, 'error')
      this.tell('failed', task.request)
    } else {
      this.deps.say(
        [text('done', request), plain(now?.answer ?? '')].filter(Boolean).join('\n'),
        'note',
      )
      this.tell('done', task.request)
    }
  }
}

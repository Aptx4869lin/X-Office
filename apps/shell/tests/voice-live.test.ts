import { afterEach, describe, expect, it, vi } from 'vitest'
import { LiveSession, tryLiveModel } from '../src/main/voice-live/live-session'
import { createLiveVoice, geminiKey, tidy } from '../src/main/voice-live/live-voice'
import { PanelTasks, type PanelPort } from '../src/main/voice-live/panel-tasks'
import { firstPlace, grown, resized } from '../src/main/voice-live/window-place'
import { previewAddresses } from '../src/main/voice/voice-agent'
import { boardList, cellValue, deckList, smallEdits } from '../src/main/voice-live/small-edits'

/** A panel that works on a request for some looks; `stop` ends it early. */
function fakePanel(looks: number) {
  const sent: string[] = []
  let left = 0
  let rollbacks = 0
  const port: PanelPort = {
    gone: () => false,
    send: async (request) => {
      sent.push(request)
      left = looks
    },
    look: async () => {
      const busy = left > 0
      if (busy) left -= 1
      if (busy && left === 0) rollbacks += 1
      return { busy, rollbacks, errors: 0, error: '', answer: '' }
    },
    question: async () => null,
    skipQuestion: async () => {},
    answer: async () => 'answered',
    acceptPlan: async () => {},
    pressStop: async () => {
      left = 0
    },
    rollBack: async () => true,
  }
  return { port, sent }
}

async function settle(tasks: PanelTasks): Promise<void> {
  for (let i = 0; i < 200 && tasks.list('a').length; i += 1) await vi.advanceTimersByTimeAsync(400)
}

const quiet = () => ({
  say: vi.fn(),
  onQuestion: vi.fn(),
  onEnd: vi.fn(),
  onState: vi.fn(),
  onAnswered: vi.fn(),
})

describe('requests for an assistant panel', () => {
  it('sends them one after the other', async () => {
    vi.useFakeTimers()
    const { port, sent } = fakePanel(3)
    const told = quiet()
    const tasks = new PanelTasks(told)
    expect(tasks.add('a', port, 'one')).toBe('started')
    expect(tasks.add('a', port, 'two')).toBe('queued')
    await vi.advanceTimersByTimeAsync(400)
    expect(sent).toEqual(['one'])
    await settle(tasks)
    expect(sent).toEqual(['one', 'two'])
    expect(told.onEnd.mock.calls).toEqual([
      ['a', true],
      ['a', true],
    ])
    expect(
      told.onState.mock.calls.map(([now]) => `${now.state} ${now.request} ${now.waiting}`),
    ).toEqual(['working one 0', 'working one 1', 'done one 1', 'working two 0', 'done two 0'])
    vi.useRealTimers()
  })

  it('is not done while the panel rests between steps or cannot be seen', async () => {
    vi.useFakeTimers()
    const { port } = fakePanel(0)
    const idle = { busy: false, rollbacks: 0, errors: 0, error: '', answer: '' }
    const busy = { ...idle, busy: true }
    const looks = [idle, busy, idle, idle, idle, busy, ...Array<null>(30).fill(null), busy]
    port.look = async () => (looks.length ? looks.shift()! : idle)
    const told = quiet()
    const tasks = new PanelTasks(told)
    tasks.add('a', port, 'one')
    while (looks.length) await vi.advanceTimersByTimeAsync(400)
    expect(told.onState).toHaveBeenCalledTimes(1)
    await settle(tasks)
    expect(told.onState).toHaveBeenLastCalledWith({ state: 'done', request: 'one', waiting: 0 })
    vi.useRealTimers()
  })

  it('reads as idle once the document is closed', async () => {
    vi.useFakeTimers()
    const { port } = fakePanel(50)
    const told = quiet()
    const tasks = new PanelTasks(told)
    tasks.add('a', port, 'one')
    await vi.advanceTimersByTimeAsync(1000)
    port.gone = () => true
    await settle(tasks)
    expect(told.onState).toHaveBeenLastCalledWith({ state: 'idle', request: '', waiting: 0 })
    vi.useRealTimers()
  })

  it('stops a running request for its correction, which goes before what waits', async () => {
    vi.useFakeTimers()
    const { port, sent } = fakePanel(50)
    const tasks = new PanelTasks(quiet())
    tasks.add('a', port, 'red')
    await vi.advanceTimersByTimeAsync(1000)
    expect(tasks.correct('a', port, 'blue')).toBe('replaced')
    expect(tasks.correct('a', port, 'green')).toBe('replaced')
    await settle(tasks)
    expect(sent).toHaveLength(2)
    expect(sent[1]).toMatch(/^green\n[\s\S]*"red"/)
    vi.useRealTimers()
  })

  it('drops everything on stop, also a request that waits for the panel', async () => {
    vi.useFakeTimers()
    const { port, sent } = fakePanel(5)
    await port.send('typed by the user')
    const tasks = new PanelTasks(quiet())
    tasks.add('a', port, 'one')
    tasks.add('a', port, 'two')
    const stopped = tasks.stop()
    await settle(tasks)
    expect(await stopped).toBe(true)
    expect(sent).toEqual(['typed by the user'])
    expect(await tasks.stop()).toBe(false)
    vi.useRealTimers()
  })
})

describe('a change only the user may allow', () => {
  it('waits past the time a question gets, and is refused on stop', async () => {
    vi.useFakeTimers()
    const { port } = fakePanel(1000)
    port.skipQuestion = vi.fn(async () => {})
    const ask = {
      key: 'edit',
      approval: true,
      title: 'edit',
      lines: [],
      options: [],
      multi: false,
      yes: 'Allow',
      no: 'No',
    }
    port.question = async () => ({ ...ask, text: 'edit' })
    const told = quiet()
    const tasks = new PanelTasks(told)
    tasks.add('a', port, 'one')
    await vi.advanceTimersByTimeAsync(120_000)
    expect(port.skipQuestion).not.toHaveBeenCalled()
    expect(told.onState).toHaveBeenLastCalledWith({
      state: 'asking',
      request: 'one',
      waiting: 0,
      ask,
    })
    // another request in line does not hide the question, and an answer goes to this one only
    tasks.add('a', port, 'two')
    expect(told.onState.mock.lastCall![0]).toMatchObject({ state: 'asking', waiting: 1, ask })
    port.answer = vi.fn(async () => 'answered')
    const yes = { yes: true, choices: [], other: '' }
    expect(await tasks.reply('other', yes)).not.toBe('answered')
    expect(port.answer).not.toHaveBeenCalled()
    expect(await tasks.reply('edit', yes)).toBe('answered')
    expect(told.onAnswered).toHaveBeenCalledWith('edit', yes)
    const stopped = tasks.stop()
    await settle(tasks)
    expect(await stopped).toBe(true)
    expect(port.skipQuestion).toHaveBeenCalled()
    vi.useRealTimers()
  })
})

describe('small edits', () => {
  const call = (kind: string, name: string, args: Record<string, unknown>) =>
    smallEdits(kind)
      .find((entry) => entry.name === name)!
      .call(args)

  it('become calls of the tools the editors have', () => {
    expect(call('docs', 'set_text_style', { blocks: [1], bold: true })).toEqual({
      tool: 'apply_ops',
      args: { ops: [{ op: 'setFont', target: { blockIndexes: [1] }, bold: true }] },
    })
    expect(call('sheets', 'set_cells', { start: 'B3', values: [['1500', '=A1', '007']] })).toEqual({
      tool: 'apply_sheet_ops',
      args: { ops: [{ op: 'set_range', start: 'B3', values: [[1500, '=A1', '007']] }] },
    })
    expect(smallEdits('pdf')).toEqual([])
  })

  it('number the objects of a board, and keep a number for its object', () => {
    const object = (id: string, rest = {}) => ({
      id,
      type: 'note',
      x: 1.4,
      y: 2,
      width: 180,
      height: 150,
      color: '#ffff00',
      ...rest,
    })
    const line = { type: 'arrow', from: 'id-a', to: 'id-b', text: 'yes\nno' }
    const all = [object('id-a'), object('id-line', line), object('id-b')]
    const list = boardList(JSON.stringify({ count: 3, objects: all }))
    expect(list).toContain('1|note|1,2 180 x 150|#ffff00|')
    expect(list).toContain('2|arrow from 1 to 3|1,2 180 x 150|#ffff00|yes / no')
    expect(boardList(JSON.stringify({ objects: all.slice(2) }))).toMatch(/^3\|note/m)
    expect(call('whiteboard', 'delete_objects', { objects: [3, 1] })).toEqual({
      tool: 'apply_whiteboard_ops',
      args: { ops: [{ op: 'delete', id: ['id-b', 'id-a'] }] },
    })
    expect(() => call('whiteboard', 'delete_objects', { objects: [99] })).toThrow(/^Not done:/)
  })

  it('keeps long digits as text', () => {
    expect(cellValue('-1.5')).toBe(-1.5)
    expect(cellValue('13800000000000000000')).toBe('13800000000000000000')
  })

  it('lists a deck in few words', () => {
    const deck = { slides: [{ index: 0, elements: [{ id: 'e_1', type: 'text', text: 'a\nb' }] }] }
    expect(deckList(JSON.stringify(deck))).toContain('e_1|text|a / b')
  })
})

describe('what comes from outside', () => {
  it('finds the key of a further Gemini account', () => {
    const settings = { providers: {}, customEndpoints: [{ vendor: 'gemini', apiKey: ' k ' }] }
    expect(geminiKey(settings)).toBe('k')
  })

  it('closes the gaps in transcribed Chinese only', () => {
    expect(tidy('\u6807 \u9898 red one')).toBe('\u6807\u9898 red one')
  })
})

describe('the voice window', () => {
  const screen = { x: 0, y: 25, width: 1440, height: 875 }

  it('opens upward from the bar and goes back to it', () => {
    const bar = firstPlace(screen, screen, false)
    const panel = grown(bar, screen)
    expect(panel.y + panel.height).toBe(bar.y + bar.height)
    expect(resized(panel, bar, 64, screen).box).toEqual(bar)
  })

  it('stays on the screen near its top, and returns to where the bar was', () => {
    const bar = { x: 10, y: 40, width: 440, height: 64 }
    const panel = grown(bar, screen)
    expect(panel.y).toBe(25)
    expect(resized(panel, bar, 64, screen).box).toEqual(bar)
    expect(resized({ ...panel, x: 300 }, bar, 64, screen).box).toMatchObject({ x: 300, height: 64 })
  })
})

it('names the cells of a loaded range, as many as are shown', () => {
  expect(previewAddresses('A1:B2')).toEqual(['A1', 'B1', 'A2', 'B2'])
  expect(previewAddresses('A1:Z500')).toHaveLength(100)
  expect(previewAddresses('')).toEqual([])
})

/** The service: it takes the key `good`, and closes on any other. */
class FakeSocket extends EventTarget {
  static last: FakeSocket
  sent: Array<Record<string, { model?: string; text?: string }>> = []
  constructor(private readonly url: string) {
    super()
    FakeSocket.last = this
    queueMicrotask(() => this.dispatchEvent(new Event('open')))
  }
  send(data: string): void {
    const message = JSON.parse(data) as FakeSocket['sent'][number]
    this.sent.push(message)
    if (!message.setup) return
    const good = this.url.endsWith('key=good')
    const answer = good
      ? new MessageEvent('message', { data: '{"setupComplete":{}}' })
      : Object.assign(new Event('close'), { reason: 'API key bad! not valid', code: 1007 })
    queueMicrotask(() => this.dispatchEvent(answer))
  }
  close(): void {}
}

describe('the connection to the model that listens', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('tells whether a key works, without repeating it', async () => {
    vi.stubGlobal('WebSocket', FakeSocket)
    expect(await tryLiveModel('good', 'some-model')).toBe('')
    expect(FakeSocket.last.sent[0]?.setup?.model).toBe('models/some-model')
    expect(await tryLiveModel('bad!', 'some-model')).toBe('API key [key] not valid')
  })

  it('sends what was typed before it was ready', async () => {
    vi.stubGlobal('WebSocket', FakeSocket)
    const nothing = (): void => {}
    await new Promise<void>((resolve) => {
      const session = new LiveSession({
        apiKey: 'good',
        model: 'm',
        system: '',
        tools: [],
        silenceMs: 1,
        onReady: resolve,
        onHeard: nothing,
        onSaid: nothing,
        onCall: nothing,
        onCancelled: nothing,
        onTurnEnd: nothing,
        onFailed: nothing,
      })
      session.text('make it bold')
    })
    expect(FakeSocket.last.sent.at(-1)).toEqual({ realtimeInput: { text: 'make it bold' } })
  })
  it('begins anew on a reset, and only while the microphone is on', async () => {
    vi.stubGlobal('WebSocket', FakeSocket)
    const live = createLiveVoice({
      key: () => 'good',
      model: () => 'm',
      emit: () => {},
      front: () => null,
      titles: async () => [],
      panel: () => null,
      call: async () => '',
      read: async () => ({ text: '', sheet: '' }),
      viewTools: () => [],
      newFile: async () => {},
      history: async () => {},
      reapply: async () => false,
    })
    const connected = () => new Promise((resolve) => setTimeout(resolve, 20))
    live.start()
    await connected()
    const before = FakeSocket.last
    live.reset()
    await connected()
    const after = FakeSocket.last
    expect(after).not.toBe(before)
    // no handle of the conversation before: nothing of it comes along
    expect(after.sent[0]?.setup).toMatchObject({ sessionResumption: {} })
    live.stop()
    live.reset()
    await connected()
    expect(FakeSocket.last).toBe(after)
  })
})

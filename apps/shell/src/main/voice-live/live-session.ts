/**
 * One conversation with a Gemini Live model over its WebSocket: audio goes up
 * without a break, tool calls come down. It outlives its connections, which
 * the service ends about once an hour. Electron-free.
 */

const ENDPOINT =
  'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent'

export const LIVE_MODEL = 'gemini-4-live'

export interface LiveTool {
  name: string
  description: string
  parameters: Record<string, unknown>
}

export interface LiveCall {
  id: string
  name: string
  args: Record<string, unknown>
}

export interface LiveSessionOptions {
  apiKey: string
  model: string
  system: string
  tools: LiveTool[]
  /** quiet that ends a sentence: shorter acts sooner, and cuts a hesitant speaker off */
  silenceMs: number
  onReady(): void
  onHeard(text: string): void
  /** what the model says: shown, never played */
  onSaid(text: string): void
  onCall(call: LiveCall): void
  onCancelled(ids: string[]): void
  onTurnEnd(): void
  /** it is over and will not come back by itself */
  onFailed(reason: string): void
}

interface ServerMessage {
  setupComplete?: unknown
  serverContent?: {
    inputTranscription?: { text?: string }
    outputTranscription?: { text?: string }
    turnComplete?: boolean
    interrupted?: boolean
  }
  toolCall?: {
    functionCalls?: Array<{ id?: string; name?: string; args?: Record<string, unknown> }>
  }
  toolCallCancellation?: { ids?: string[] }
  sessionResumptionUpdate?: { newHandle?: string; resumable?: boolean }
  goAway?: unknown
}

const SETUP_TIMEOUT_MS = 20_000
// audio held while a connection is being made: about ten seconds of 64 ms frames
const HELD_FRAMES = 160
const MAX_TRIES = 3

export class LiveSession {
  private socket: WebSocket | null = null
  private ready = false
  private over = false
  private handle: string | undefined
  private tries = 0
  private held: string[] = []
  private typed: string[] = []
  private timer: NodeJS.Timeout | undefined

  constructor(private readonly options: LiveSessionOptions) {
    this.connect()
  }

  audio(pcm: ArrayBuffer): void {
    const data = Buffer.from(pcm).toString('base64')
    if (this.ready) return this.sendAudio(data)
    this.held.push(data)
    if (this.held.length > HELD_FRAMES) this.held.shift()
  }

  text(text: string): void {
    if (!this.ready) return void this.typed.push(text)
    this.send({ realtimeInput: { text } })
  }

  respond(
    call: LiveCall,
    response: Record<string, unknown>,
    scheduling: 'INTERRUPT' | 'WHEN_IDLE' | 'SILENT',
  ): void {
    this.send({
      toolResponse: {
        functionResponses: [{ id: call.id, name: call.name, response, scheduling }],
      },
    })
  }

  close(): void {
    this.over = true
    clearTimeout(this.timer)
    this.drop()
  }

  private drop(): void {
    const { socket } = this
    this.socket = null
    this.ready = false
    socket?.close()
  }

  private send(message: unknown): void {
    if (this.ready) this.socket?.send(JSON.stringify(message))
  }

  private sendAudio(data: string): void {
    this.send({ realtimeInput: { audio: { data, mimeType: 'audio/pcm;rate=16000' } } })
  }

  private connect(): void {
    const { apiKey, model, system, tools, silenceMs } = this.options
    const socket = new WebSocket(`${ENDPOINT}?key=${encodeURIComponent(apiKey)}`)
    socket.binaryType = 'arraybuffer'
    this.socket = socket
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.lost(socket, 'no answer from Gemini'), SETUP_TIMEOUT_MS)
    socket.addEventListener('open', () => {
      socket.send(
        JSON.stringify({
          setup: {
            model: `models/${model}`,
            generationConfig: { responseModalities: ['AUDIO'] },
            systemInstruction: { parts: [{ text: system }] },
            tools: [{ functionDeclarations: tools }],
            realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: silenceMs } },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            contextWindowCompression: { slidingWindow: {} },
            sessionResumption: this.handle ? { handle: this.handle } : {},
          },
        }),
      )
    })
    socket.addEventListener('message', (event) => {
      if (this.socket !== socket) return
      const raw: unknown = event.data
      const text = typeof raw === 'string' ? raw : Buffer.from(raw as ArrayBuffer).toString('utf8')
      let message: ServerMessage
      try {
        message = JSON.parse(text) as ServerMessage
      } catch {
        return
      }
      this.receive(message, socket)
    })
    socket.addEventListener('close', (event) =>
      this.lost(socket, event.reason || `the connection closed (${event.code})`),
    )
    // a close with the reason follows
    socket.addEventListener('error', () => {})
  }

  private receive(message: ServerMessage, socket: WebSocket): void {
    const { options } = this
    if (message.setupComplete) {
      clearTimeout(this.timer)
      this.ready = true
      for (const data of this.held.splice(0)) this.sendAudio(data)
      for (const text of this.typed.splice(0)) this.text(text)
      options.onReady()
    }
    const update = message.sessionResumptionUpdate
    if (update?.resumable && update.newHandle) this.handle = update.newHandle
    const content = message.serverContent
    if (content?.inputTranscription?.text) options.onHeard(content.inputTranscription.text)
    if (content?.outputTranscription?.text) options.onSaid(content.outputTranscription.text)
    for (const call of message.toolCall?.functionCalls ?? []) {
      if (call.id && call.name)
        options.onCall({ id: call.id, name: call.name, args: call.args ?? {} })
    }
    if (message.toolCallCancellation?.ids) options.onCancelled(message.toolCallCancellation.ids)
    if (content?.turnComplete || content?.interrupted) {
      this.tries = 0
      options.onTurnEnd()
    }
    if (message.goAway) this.lost(socket, 'the connection is being renewed')
  }

  private lost(socket: WebSocket, reason: string): void {
    if (this.over || this.socket !== socket) return
    const wasReady = this.ready
    clearTimeout(this.timer)
    this.drop()
    // refused at the start: the key, the model or the quota, which another try does not change
    if ((!wasReady && !this.handle) || this.tries >= MAX_TRIES) {
      this.over = true
      const { apiKey } = this.options
      return this.options.onFailed(reason.split(apiKey).join('[key]'))
    }
    this.tries += 1
    this.timer = setTimeout(() => this.connect(), 500 * this.tries)
  }
}

/** Whether the service takes this key and model: '' or why not. */
export function tryLiveModel(apiKey: string, model: string): Promise<string> {
  return new Promise((resolve) => {
    const nothing = (): void => {}
    const end = (reason: string): void => {
      session.close()
      resolve(reason)
    }
    const session = new LiveSession({
      apiKey,
      model,
      system: 'Say nothing.',
      tools: [],
      silenceMs: 500,
      onReady: () => end(''),
      onHeard: nothing,
      onSaid: nothing,
      onCall: nothing,
      onCancelled: nothing,
      onTurnEnd: nothing,
      onFailed: end,
    })
  })
}

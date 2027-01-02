/** IPC surface of the experimental voice-control window (see src/main/voice). */

export const VOICE_CHANNELS = {
  status: 'voice:status',
  micAccess: 'voice:mic-access',
  text: 'voice:text',
  stop: 'voice:stop',
  reset: 'voice:reset',
  openSettings: 'voice:open-settings',
  event: 'voice:event',
  liveStart: 'voice:live-start',
  liveFrame: 'voice:live-frame',
  liveStop: 'voice:live-stop',
  layout: 'voice:layout',
  listening: 'voice:listening',
  reply: 'voice:reply',
} as const

/** sample rate the window records at and the model expects */
export const VOICE_SAMPLE_RATE = 16000

export interface VoiceStatus {
  /** there is a key for the model that listens */
  ready: boolean
  /** title of the tab in front, when voice works in it */
  document: string | null
}

/** What the assistant wants to know before it goes on, as the voice bar shows it. */
export interface VoiceAsk {
  /** tells one question from the next, so that an answer never goes to another one */
  key: string
  /** a change to allow or not; else a question with options */
  approval: boolean
  title: string
  /** what would change */
  lines: Array<{ sign: string; text: string }>
  options: string[]
  multi: boolean
  /** words of the two buttons: allow or confirm, and decline or leave it to the assistant */
  yes: string
  no: string
}

export interface VoiceAskReply {
  /** of a change; also false for a question left to the assistant */
  yes: boolean
  choices: string[]
  other: string
}

export interface VoiceBackState {
  state: 'idle' | 'working' | 'asking' | 'done' | 'failed' | 'stopped'
  request: string
  waiting: number
  ask?: VoiceAsk
}

export type VoiceEvent =
  /** the model that listens is connected, or no longer is */
  | { type: 'front'; ready: boolean }
  /** how the assistant in the chat panel stands; `waiting` is in line behind `request` */
  | ({ type: 'back' } & VoiceBackState)
  /** a question has its answer, by word or by click */
  | { type: 'answered'; key: string; yes: boolean; choices: string[] }
  /** called up to type into: the panel opens */
  | { type: 'open' }
  /** the sentence so far, while it is still being said */
  | { type: 'partial'; text: string }
  | { type: 'heard'; text: string }
  | { type: 'ignored'; reason: 'stop' }
  | {
      type: 'reply'
      text: string
      /** words of the listening model's own, which are to be read; else it is told by a movement */
      says?: boolean
      /** about the work of the chat panel's assistant, whose state has a line of its own */
      back?: boolean
    }
  | { type: 'error'; message: string; back?: boolean }

export interface VoiceWindowApi {
  status(): Promise<VoiceStatus>
  /** macOS microphone consent; true elsewhere */
  micAccess(): Promise<boolean>
  /** everything the microphone hears as mono PCM16 at VOICE_SAMPLE_RATE, from start to stop */
  liveStart(): void
  liveFrame(pcm: ArrayBuffer): void
  liveStop(): void
  /** the window takes this height, as far as there is room; it stands on its foot */
  layout(height: number): Promise<void>
  /** the user's answer to what the assistant asks */
  reply(key: string, reply: VoiceAskReply): void
  /** the microphone was turned on or off, for the button in the tab bar */
  listening(on: boolean): void
  /** a typed command, carried out like a spoken one */
  text(command: string): void
  /** stops the assistant and drops what waits */
  stop(): void
  /** the listening model forgets what was said; the microphone stays as it is */
  reset(): void
  /** brings GenOffice forward with the voice control settings open */
  openSettings(): void
  onEvent(handler: (event: VoiceEvent) => void): () => void
  /** the app's language was switched in Settings while this window is open */
  onLanguageChanged(handler: (lang: string) => void): () => void
}

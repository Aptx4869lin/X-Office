/** IPC surface of the experimental voice-control window (see src/main/voice). */

export const VOICE_CHANNELS = {
  status: 'voice:status',
  micAccess: 'voice:mic-access',
  utterance: 'voice:utterance',
  utteranceStart: 'voice:utterance-start',
  utteranceFrame: 'voice:utterance-frame',
  utteranceCancel: 'voice:utterance-cancel',
  utterancePause: 'voice:utterance-pause',
  utteranceResume: 'voice:utterance-resume',
  text: 'voice:text',
  composing: 'voice:composing',
  stop: 'voice:stop',
  clear: 'voice:clear',
  openSettings: 'voice:open-settings',
  speech: 'voice:speech',
  spoke: 'voice:spoke',
  attach: 'voice:attach',
  pickFiles: 'voice:pick-files',
  detach: 'voice:detach',
  confirm: 'voice:confirm',
  event: 'voice:event',
  liveStart: 'voice:live-start',
  liveFrame: 'voice:live-frame',
  liveStop: 'voice:live-stop',
  layout: 'voice:layout',
  listening: 'voice:listening',
  reply: 'voice:reply',
} as const

/** sample rate the window records at and the recognizer expects */
export const VOICE_SAMPLE_RATE = 16000

export interface VoiceStatus {
  /** what cannot run as it is set in Settings, the most disabling first */
  notReady: Array<'fast' | 'asr' | 'tts'>
  /** the active tab when it is a document this feature can edit */
  document: { title: string; kind: string } | null
  /** the microphone goes to a live model that edits while it listens */
  live?: boolean
}

/** A file that goes with the next command, typed or spoken. */
export interface VoiceFile {
  path: string
  name: string
  /** lowercased, without the dot */
  ext: string
  sizeBytes: number
  /** a small picture of an image, as a data URL */
  thumb?: string
}

export interface VoiceFileRejection {
  name: string
  reason: 'type' | 'size' | 'count'
}

/**
 * An action about to be taken that the user is asked about first: what it presses or types, and in which application.
 * `label` is the words on the button, the menu item or the place something is dropped on, or the keys.
 */
export interface VoiceConfirm {
  id: string
  kind: 'press' | 'keys' | 'enter' | 'password' | 'passwordEnter' | 'drop' | 'drag'
  label: string
  app: string
}

/** A stretch of a spoken reply: PCM16 to play as it is, or an audio file to decode. */
/** a piece of a PCM16 or an MP3 stream, or a whole audio file */
export type VoiceSpeechPart =
  { pcm: ArrayBuffer; sampleRate: number } | { mp3: ArrayBuffer } | { audio: ArrayBuffer }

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
  | { type: 'state'; state: 'idle' | 'transcribing' | 'thinking' }
  /** live voice: the model that listens is connected, or no longer is */
  | { type: 'front'; ready: boolean }
  /** live voice: how the assistant in the chat panel stands; `waiting` is in line behind `request` */
  | ({ type: 'back' } & VoiceBackState)
  /** live voice: a question has its answer, by word or by click */
  | { type: 'answered'; key: string; yes: boolean; choices: string[] }
  /** called up to type into: the panel opens */
  | { type: 'open' }
  /** the utterance so far, while it is still being said; '' takes it back */
  | { type: 'partial'; text: string }
  | { type: 'heard'; text: string; asrMs: number; files?: string[] }
  /** what is waiting to go with the next command */
  | { type: 'files'; files: VoiceFile[] }
  | { type: 'ignored'; reason: 'empty' | 'stop' }
  /** `quiet`: shown, not read aloud, since what it did is plain to see */
  | {
      type: 'reply'
      text: string
      mutated: boolean
      totalMs: number
      unfinished?: boolean
      quiet?: boolean
      /** live voice: words of the listening model's own, which are to be read; else it is told by a movement */
      says?: boolean
      /** about the work of the chat panel's assistant, whose state has a line of its own */
      back?: boolean
    }
  /** an action waits for the user's go-ahead: shown with two buttons and read aloud */
  | ({ type: 'confirm' } & VoiceConfirm)
  /** the question with this id is over, however it was answered */
  | { type: 'confirmed'; id: string }
  /** something the assistant panel wants the user to know or answer */
  | { type: 'note'; text: string }
  | { type: 'error'; message: string; back?: boolean }
  /** the utterance sent with this id has left the recognizer, whatever came of it */
  | { type: 'settled'; id: string }
  /** the next stretch of the reply `speech` was called for with this id */
  | ({ type: 'speech'; id: string } & VoiceSpeechPart)
  /** that reply has no more stretches; `left` is what could not be read aloud, '' when all was */
  | { type: 'spoken'; id: string; left: string }

/** One time a reply was stopped because somebody seemed to talk over it; times in ms. */
export interface VoiceSpeechPause {
  atMs: number
  /** the detector heard speech, or an utterance was still with the recognizer */
  by: 'speaking' | 'recognizing'
  score?: number
  level: number
  forMs?: number
}

/** How a spoken reply played, as the window that played it saw it; times in ms. */
export interface VoiceSpeechReport {
  chars: number
  detector: 'model' | 'level'
  format?: 'pcm' | 'mp3' | 'file'
  firstAudioMs?: number
  audioMs: number
  /** times the audio ran out before the next stretch came, and the silence that left */
  gaps: number
  gapMs: number
  pauses: VoiceSpeechPause[]
  ended: 'played' | 'dropped' | 'no-audio'
}

export interface VoiceWindowApi {
  status(): Promise<VoiceStatus>
  /** macOS microphone consent; true elsewhere */
  micAccess(): Promise<boolean>
  /** speech began: the audio up to now, then frame by frame, so it is recognized while it is said */
  utteranceStart(pcm: ArrayBuffer): void
  utteranceFrame(pcm: ArrayBuffer): void
  /** what began was not speech after all */
  utteranceCancel(): void
  /** live voice: everything the microphone hears, from start to stop */
  liveStart(): void
  liveFrame(pcm: ArrayBuffer): void
  liveStop(): void
  /** the window takes this height, as far as there is room; it stands on its foot */
  layout(height: number): Promise<void>
  /** live voice: the user's answer to what the assistant asks */
  reply(key: string, reply: VoiceAskReply): void
  /** the microphone was turned on or off, for the button in the tab bar */
  listening(on: boolean): void
  /** the speaker paused, then went on after all */
  utterancePause(): void
  utteranceResume(): void
  /** the whole utterance as mono PCM16 at VOICE_SAMPLE_RATE, once it has ended; `settled` answers with the id */
  utterance(pcm: ArrayBuffer, id: string, silentMs?: number): void
  /** a typed command, run the same way as a spoken one */
  text(command: string): void
  /** the text box holds a line not sent yet, or no longer does: a command in flight waits for it */
  composing(on: boolean): void
  /** dropped or pasted files join what goes with the next command; resolves with the ones that cannot */
  attach(files: File[]): Promise<VoiceFileRejection[]>
  /** the same through the system's file dialog */
  pickFiles(): Promise<VoiceFileRejection[]>
  detach(path: string): void
  /** the answer to the question shown with this id */
  confirm(id: string, yes: boolean): void
  /** cancels the command in flight and the one waiting behind it */
  stop(): void
  /** stop, and forget the earlier turns the model is shown and the files waiting */
  clear(): void
  /** brings GenOffice forward with the voice control settings open */
  openSettings(): void
  /** `text` read aloud: `speech` events carrying `id`, then one `spoken` */
  speech(id: string, text: string): void
  /** how the reply asked for last was heard, for the log */
  spoke(report: VoiceSpeechReport): void
  onEvent(handler: (event: VoiceEvent) => void): () => void
  /** the app's language was switched in Settings while this window is open */
  onLanguageChanged(handler: (lang: string) => void): () => void
}

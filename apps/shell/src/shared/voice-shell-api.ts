/**
 * What the shell window uses of the experimental voice control: the Settings
 * switch, the model settings under it, and the tab bar button. Kept apart from
 * voice-api.ts so the shell preload and the voice-window preload share no
 * module: a shared chunk would have to be `require`d, which a sandboxed
 * preload cannot do.
 */

export const VOICE_SHELL_CHANNELS = {
  getEnabled: 'voice:get-enabled',
  setEnabled: 'voice:set-enabled',
  showWindow: 'voice:show-window',
  enabledChanged: 'voice:enabled-changed',
  getWindowOpen: 'voice:get-window-open',
  windowOpenChanged: 'voice:window-open-changed',
  listeningChanged: 'voice:listening-changed',
  testModel: 'voice:test-model',
  getPrefs: 'voice:get-prefs',
  setPrefs: 'voice:set-prefs',
  prefsChanged: 'voice:prefs-changed',
} as const

/** an Electron accelerator: Cmd+Shift+Space on macOS, Ctrl+Shift+Space elsewhere */
export const VOICE_SUMMON_SHORTCUT = 'CommandOrControl+Shift+Space'

/** The model that listens: Gemini Live, the one service voice control speaks with. */
export interface VoiceModel {
  /** '' to use a Gemini key given under AI Model */
  apiKey: string
  /** '' for the usual one */
  model: string
}

export interface VoicePrefs extends VoiceModel {
  /** an Electron accelerator that brings the voice window forward */
  shortcut: string
}

export interface VoicePrefsState extends VoicePrefs {
  /** false when another application holds the shortcut */
  shortcutBound: boolean
  /** Gemini has a key under AI Model */
  keyElsewhere: boolean
}

export interface VoiceShellApi {
  getEnabled(): Promise<boolean>
  setEnabled(on: boolean): Promise<boolean>
  /** open the voice window, or bring it to the front when it is already open */
  showWindow(): void
  onEnabledChanged(handler: (on: boolean) => void): () => void
  /** the voice window is up, so the microphone is in use */
  getWindowOpen(): Promise<boolean>
  onWindowOpenChanged(handler: (open: boolean) => void): () => void
  /** its microphone was turned on or off */
  onListeningChanged(handler: (on: boolean) => void): () => void
  getPrefs(): Promise<VoicePrefsState>
  /** only the fields given change: the rest stay as they are stored */
  setPrefs(change: Partial<VoicePrefs>): Promise<VoicePrefsState>
  onPrefsChanged(handler: (state: VoicePrefsState) => void): () => void
  /** connects with these, saved or not: '' when it works, else why not */
  testModel(model: VoiceModel): Promise<string>
}

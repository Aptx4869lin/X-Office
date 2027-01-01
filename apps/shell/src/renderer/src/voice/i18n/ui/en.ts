import type { zh } from './zh'

export const en = {
  windowTitle: 'Voice control',
  micTurnOn: 'Turn microphone on',
  micTurnOff: 'Turn microphone off',
  listening: 'Listening',
  noDocument: 'No document open',
  micDenied: 'Microphone access was denied.',
  micMissing: 'No microphone was found. Connect one, then try again.',
  micBusy: 'The microphone could not be opened. Another app may be using it.',
  micSilent:
    'No sound is coming from the microphone. Check that it is not muted, or pick another one.',
  micBlockedWindows:
    'Windows is blocking the microphone. Allow desktop apps to use it under Settings > Privacy & security > Microphone.',
  microphone: 'Microphone',
  placeholder: 'Or type a command',
  send: 'Send',
  stop: 'Stop current task',
  clear: 'Clear conversation',
  openSettings: 'Voice control settings',
  stopped: 'Stopped.',
  prefsTitle: 'Voice control preferences',
  shortcut: 'Shortcut',
  shortcutHint:
    'Brings the voice window forward from any application. Click, then press the keys you want.',
  shortcutPress: 'Press the keys…',
  shortcutTaken: 'Another application is using this shortcut.',
  shortcutReset: 'Reset',
} satisfies Record<keyof typeof zh, string>

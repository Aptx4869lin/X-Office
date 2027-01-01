import type { zh } from './zh'

export const de = {
  windowTitle: 'Sprachsteuerung',
  micTurnOn: 'Mikrofon einschalten',
  micTurnOff: 'Mikrofon ausschalten',
  listening: 'Hört zu',
  noDocument: 'Kein Dokument geöffnet',
  micDenied: 'Der Zugriff auf das Mikrofon wurde verweigert.',
  micMissing:
    'Es wurde kein Mikrofon gefunden. Schließen Sie eines an und versuchen Sie es erneut.',
  micBusy:
    'Das Mikrofon konnte nicht geöffnet werden. Möglicherweise wird es von einer anderen App verwendet.',
  micSilent:
    'Vom Mikrofon kommt kein Ton. Prüfen Sie, ob es stummgeschaltet ist, oder wählen Sie ein anderes.',
  micBlockedWindows:
    'Windows blockiert das Mikrofon. Erlauben Sie Desktop-Apps den Zugriff unter Einstellungen > Datenschutz und Sicherheit > Mikrofon.',
  microphone: 'Mikrofon',
  placeholder: 'Oder Befehl eintippen',
  send: 'Senden',
  stop: 'Aktuelle Aufgabe stoppen',
  clear: 'Unterhaltung löschen',
  openSettings: 'Einstellungen der Sprachsteuerung',
  stopped: 'Gestoppt.',
  prefsTitle: 'Einstellungen der Sprachsteuerung',
  shortcut: 'Tastenkürzel',
  shortcutHint:
    'Holt das Sprachfenster aus jeder Anwendung nach vorn. Klicken, dann die gewünschten Tasten drücken.',
  shortcutPress: 'Tasten drücken…',
  shortcutTaken: 'Eine andere Anwendung verwendet dieses Tastenkürzel.',
  shortcutReset: 'Zurücksetzen',
} satisfies Record<keyof typeof zh, string>
